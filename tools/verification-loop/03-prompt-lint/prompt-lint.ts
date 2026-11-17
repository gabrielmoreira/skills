/**
 * Phase 3: Prompt Lint
 * Static analysis of prompt construction before Jev calls.
 * Checks P-01 through P-05 from PSEUDO.md.
 *
 * Usage:
 *   node prompt-lint.ts --file prompts/my-prompt.txt
 *   node prompt-lint.ts --dir prompts/
 *   node prompt-lint.ts --file prompts/my-prompt.txt --manifest evals/manifest.json
 */

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { measureState, verdict, type Finding } from "../shared/index.ts";

export interface PromptCheck {
  readonly id: string;
  readonly severity: Finding["severity"];
  readonly description: string;
  /** The check describes a judge call and says nothing about an agent task. */
  readonly judgeOnly?: true;
  detect(content: string, manifest?: unknown, filepath?: string): Finding[];
}

export interface LintPromptOptions {
  manifest?: unknown;
  filepath?: string;
  /** The text is a scenario task handed to an agent, not a judge call. */
  task?: boolean;
}

export interface LintPromptFileOptions {
  manifest?: unknown;
}

export interface EvalManifestLike {
  stateFixture?: string;
  [key: string]: unknown;
}

// --- Constants ---

const P_03_HARD_CAP = 30_000;
const P_03_WARN_CAP = 24_000;

const BALANCE_TAGS = [
  "state",
  "scenario",
  "rubric",
  "criteria",
  "instructions",
  "context",
  "rules",
] as const;

const CONVERSATIONAL_PATTERNS: readonly RegExp[] = [
  /please (evaluate|judge|analyze|classify|determine)/i,
  /as an ai/i,
  /you are a helpful/i,
  /thank you/i,
  /let's think step by step/i,
  /in this task, you will/i,
  /hello/i,
];

// --- Check Definitions ---

export const PROMPT_CHECKS: readonly PromptCheck[] = [
  {
    id: "P-01",
    severity: "defect",
    description: "State size within Jev char budget (hard cap: 30k, warn: 24k)",
    detect(content: string, manifest?: unknown, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      const stateContent = extractState(content, manifest);
      const budget = measureState(stateContent, P_03_HARD_CAP);

      if (!budget.ok) {
        findings.push({
          checkId: "P-01",
          severity: "defect",
          location: `${file}`,
          message: `State exceeds hard budget: ${budget.size} chars (limit: ${P_03_HARD_CAP}, ratio: ${(budget.ratio * 100).toFixed(1)}%)`,
        });
      } else if (budget.size > P_03_WARN_CAP) {
        findings.push({
          checkId: "P-01",
          severity: "flaw",
          location: `${file}`,
          message: `State exceeds warn threshold: ${budget.size} chars (warn cap: ${P_03_WARN_CAP}, ${(budget.ratio * 100).toFixed(1)}% of hard cap)`,
        });
      }
      return findings;
    },
  },
  {
    id: "P-02",
    severity: "defect",
    description: "Structural XML tags properly paired and balanced",
    detect(content: string, _manifest?: unknown, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      for (const tag of BALANCE_TAGS) {
        const opens = (content.match(new RegExp(`<${tag}[>\\s]`, "gi")) || []).length;
        const closes = (content.match(new RegExp(`</${tag}>`, "gi")) || []).length;
        if (opens !== closes) {
          findings.push({
            checkId: "P-02",
            severity: "defect",
            location: `${file}`,
            message: `Unbalanced <${tag}> tags: ${opens} open, ${closes} close`,
          });
        }
      }
      return findings;
    },
  },
  {
    id: "P-03",
    severity: "flaw",
    description: "Single question per call (no multiple question bundles)",
    judgeOnly: true,
    detect(content: string, _manifest?: unknown, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      // Look for questions object with > 1 top-level key
      const qBlock = content.match(/questions:\s*\{([\s\S]*?)\n\s*\}/);
      if (qBlock) {
        const qKeys = qBlock[1].match(/^\s*["']?([a-zA-Z_]\w*)["']?\s*:/gm) || [];
        if (qKeys.length > 1) {
          findings.push({
            checkId: "P-03",
            severity: "flaw",
            location: `${file}`,
            message: `Multiple questions (${qKeys.length}) bundled in single call — Jev requires atomic question calls`,
          });
        }
      }
      return findings;
    },
  },
  {
    id: "P-04",
    severity: "flaw",
    description: "State explicitly delimited",
    judgeOnly: true,
    detect(content: string, _manifest?: unknown, file: string = "<inline>"): Finding[] {
      const hasStateTag =
        /<state>[\s\S]*?<\/state>/i.test(content) ||
        /<scenario>[\s\S]*?<\/scenario>/i.test(content) ||
        /state:\s*["'`]/.test(content);
      if (hasStateTag || content.length <= 200) return [];
      return [
        {
          checkId: "P-04",
          severity: "flaw",
          location: `${file}`,
          message: "Prompt lacks explicit <state>...</state> delimiters",
        },
      ];
    },
  },
  {
    id: "P-04",
    severity: "flaw",
    description: "Free of unfilled template variables",
    detect(content: string, _manifest?: unknown, file: string = "<inline>"): Finding[] {
      // Unfilled template variables like ${foo} or {{foo}}
      const vars = content.match(/\{\{([a-zA-Z_]\w*)\}\}|\$\{([a-zA-Z_]\w*)\}/g);
      if (!vars) return [];
      return [
        {
          checkId: "P-04",
          severity: "flaw",
          location: `${file}`,
          message: `Unescaped template variables found: ${vars.slice(0, 3).join(", ")}`,
        },
      ];
    },
  },
  {
    id: "P-05",
    severity: "note",
    description: "No conversational boilerplate in system/prompt text",
    judgeOnly: true,
    detect(content: string, _manifest?: unknown, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      for (const pat of CONVERSATIONAL_PATTERNS) {
        const m = content.match(pat);
        if (m) {
          findings.push({
            checkId: "P-05",
            severity: "note",
            location: `${file}`,
            message: `Conversational boilerplate detected: "${m[0]}"`,
          });
        }
      }
      return findings;
    },
  },
];

// --- State Extraction Helper ---

export function extractState(
  content: string,
  manifest: unknown = null,
  baseDir: string = ".",
): string {
  // 1. Direct <state> tag content
  const stateMatch = content.match(/<state>([\s\S]*?)<\/state>/i);
  if (stateMatch) return stateMatch[1];

  // 2. Manifest state fixture reference
  if (
    manifest &&
    typeof manifest === "object" &&
    "stateFixture" in manifest &&
    typeof (manifest as EvalManifestLike).stateFixture === "string"
  ) {
    const fixturePath = resolve(baseDir, (manifest as EvalManifestLike).stateFixture!);
    if (existsSync(fixturePath)) {
      return readFileSync(fixturePath, "utf-8");
    }
  }

  // 3. Look for state: "..." in code/JSON
  const propMatch = content.match(/state:\s*["'`]?([\s\S]*?)["'`]?(?:,\s*\n|\s*\})/);
  if (propMatch) return propMatch[1];

  // 4. Fallback: entire content
  return content;
}

// --- Engine ---

export function lintPrompt(
  content: string,
  { manifest, filepath = "<inline>", task = false }: LintPromptOptions = {},
): Finding[] {
  const findings: Finding[] = [];
  for (const check of PROMPT_CHECKS) {
    if (task && check.judgeOnly) continue;
    findings.push(...check.detect(content, manifest, filepath));
  }
  return findings;
}

export function lintPromptFile(filepath: string, options: LintPromptFileOptions = {}): Finding[] {
  const content = readFileSync(filepath, "utf-8");
  return lintPrompt(content, { manifest: options.manifest, filepath });
}

// --- CLI ---

const isMain =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const { values, positionals } = parseArgs({
    options: {
      file: { type: "string", short: "f" },
      dir: { type: "string", short: "d" },
      manifest: { type: "string", short: "m" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  if (values.help) {
    console.log(`Usage: node prompt-lint.ts [options] [files...]
Options:
  -f, --file <path>        Lint a single prompt file
  -d, --dir <path>         Lint all files in a directory
  -m, --manifest <path>    Eval manifest JSON for state fixture resolution
  --json                   Output findings as JSON
  -h, --help               Show this help`);
    process.exit(0);
  }

  let manifest: unknown = null;
  if (values.manifest && existsSync(values.manifest)) {
    manifest = JSON.parse(readFileSync(values.manifest, "utf-8"));
  }

  const files: string[] = [];
  if (values.file) files.push(values.file);
  files.push(...positionals);

  if (files.length === 0) {
    console.error("Error: No files specified. Use -f, -d, or provide file paths.");
    process.exit(1);
  }

  const findings: Finding[] = [];
  for (const f of files) {
    findings.push(...lintPromptFile(f, { manifest }));
  }

  const v = verdict("prompt-lint", findings, {
    metadata: {
      filesEvaluated: files.length,
      checkCount: PROMPT_CHECKS.length,
    },
  });

  if (values.json) {
    console.log(JSON.stringify(v, null, 2));
  } else {
    console.log(
      `Prompt Lint: ${v.verdict.toUpperCase()} (${v.findings.length} findings across ${files.length} file(s))`,
    );
    for (const f of v.findings) {
      console.log(`  [${f.severity.toUpperCase()}] ${f.checkId}: ${f.message}`);
      console.log(`    at ${f.location}`);
    }
  }

  process.exit(v.findings.some((f) => f.severity === "defect") ? 1 : 0);
}
