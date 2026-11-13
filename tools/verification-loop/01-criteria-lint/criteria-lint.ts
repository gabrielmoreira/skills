/**
 * Phase 1: Criteria Lint
 * Static analysis of Jev criteria definitions.
 * Checks C-01 through C-06 from PSEUDO.md.
 *
 * Usage:
 *   node criteria-lint.ts --file evals/my-eval.js
 *   node criteria-lint.ts --dir evals/
 */

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { INSTRUMENTS, verdict, type Finding } from "../shared/index.ts";

export interface CriteriaCheck {
  readonly id: string;
  readonly severity: Finding["severity"];
  readonly description: string;
  detect(content: string, instrumentId?: string, filepath?: string): Finding[];
}

export interface LintCriteriaOptions {
  instrumentId?: string;
  filepath?: string;
}

export interface LintCriteriaFileOptions {
  instrumentId?: string;
}

// --- Check Definitions ---

export const CRITERIA_CHECKS: readonly CriteriaCheck[] = [
  {
    id: "C-01",
    severity: "defect",
    description: "Criteria count valid for question type (score >= 2, choice >= 2)",
    detect(content: string, _instId?: string, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];

      // Check score questions have >= 2 levels
      const scoreBlocks = content.matchAll(
        /type:\s*["']score["'][\s\S]*?criteria:\s*\[([\s\S]*?)\]/g,
      );
      for (const m of scoreBlocks) {
        const items = m[1]
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && !s.startsWith("//"));
        if (items.length < 2) {
          findings.push({
            checkId: "C-01",
            severity: "defect",
            location: `${file}`,
            message: `Score question has ${items.length} criteria level(s), minimum is 2`,
          });
        }
      }

      // Check choice questions have >= 2 options
      const choiceBlocks = content.matchAll(
        /type:\s*["']choice["'][\s\S]*?criteria:\s*\{([\s\S]*?)\}/g,
      );
      for (const m of choiceBlocks) {
        const keys = m[1]
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith("//") && l.includes(":"));
        if (keys.length < 2) {
          findings.push({
            checkId: "C-01",
            severity: "defect",
            location: `${file}`,
            message: `Choice question has ${keys.length} option(s), minimum is 2`,
          });
        }
      }

      return findings;
    },
  },
  {
    id: "C-02",
    severity: "defect",
    description: "No duplicate criterion keys in choice/criteria objects",
    detect(content: string, _instId?: string, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      const critBlocks = content.matchAll(/criteria:\s*\{([\s\S]*?)\}/g);
      for (const m of critBlocks) {
        const lines = m[1].split("\n");
        const seen = new Set<string>();
        for (const line of lines) {
          const keyMatch = line.match(/^\s*["']?([a-zA-Z_]\w*)["']?\s*:/);
          if (keyMatch) {
            const key = keyMatch[1];
            if (seen.has(key)) {
              findings.push({
                checkId: "C-02",
                severity: "defect",
                location: `${file}`,
                message: `Duplicate criterion key '${key}' in criteria object`,
              });
            }
            seen.add(key);
          }
        }
      }
      return findings;
    },
  },
  {
    id: "C-03",
    severity: "flaw",
    description: "Instructions labels match criteria keys (no orphaned labels)",
    detect(content: string, _instId?: string, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      const choiceBlocks = content.matchAll(
        /instructions:\s*["']([^"']+)["'][\s\S]*?criteria:\s*\{([\s\S]*?)\}/g,
      );
      for (const match of choiceBlocks) {
        const instructions = match[1] ?? "";
        const criteriaBody = match[2] ?? "";
        const keys = (criteriaBody.match(/\b([a-zA-Z_]\w*):/g) ?? []).map((key) =>
          key.replace(":", ""),
        );

        // A label may be quoted, or follow "as"/"return"/"label" -- and one
        // "as" can introduce a list: "classify as accepted or rejected".
        // Reading only the first word of that list is how the orphaned label,
        // which is the whole point of this check, went unreported.
        const labels = new Set<string>();
        for (const quoted of instructions.matchAll(/['"`]([a-zA-Z_]\w*)['"`]/g)) {
          labels.add(quoted[1]!);
        }
        for (const introduced of instructions.matchAll(
          /\b(?:as|return|label)\s+([a-zA-Z_]\w*(?:\s*(?:,|\bor\b)\s*[a-zA-Z_]\w*)*)/gi,
        )) {
          for (const label of introduced[1]!.split(/\s*(?:,|\bor\b)\s*/i)) {
            if (label) labels.add(label);
          }
        }

        for (const label of labels) {
          if (keys.includes(label)) continue;
          if (["true", "false", "score", "choice", "bool"].includes(label)) continue;
          findings.push({
            checkId: "C-03",
            severity: "flaw",
            location: `${file}`,
            message: `Instructions reference '${label}' which is not in criteria keys [${keys.join(", ")}]`,
          });
        }
      }
      return findings;
    },
  },
  {
    id: "C-04",
    severity: "flaw",
    description: "No empty criteria descriptions",
    detect(content: string, _instId?: string, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      // Empty string in array: ["", ...] or ["valid", ""]
      const emptyArrayItem = content.match(/criteria:\s*\[[\s\S]*?["']\s*["'][\s\S]*?\]/);
      if (emptyArrayItem) {
        findings.push({
          checkId: "C-04",
          severity: "flaw",
          location: `${file}`,
          message: "Empty string found in criteria array",
        });
      }

      // Empty value in object: key: "" or key: null
      const emptyObjVal = content.match(
        /criteria:\s*\{[\s\S]*?\b\w+\s*:\s*(?:["']\s*["']|null)[\s\S]*?\}/,
      );
      if (emptyObjVal) {
        findings.push({
          checkId: "C-04",
          severity: "flaw",
          location: `${file}`,
          message: "Empty or null description in criteria object",
        });
      }
      return findings;
    },
  },
  {
    id: "C-05",
    severity: "flaw",
    description: "Score criteria are strictly ordered by level index",
    detect(content: string, _instId?: string, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      const scoreBlocks = content.matchAll(
        /type:\s*["']score["'][\s\S]*?criteria:\s*\[([\s\S]*?)\]/g,
      );
      for (const m of scoreBlocks) {
        const items = m[1]
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""))
          .filter((s) => s.length > 0);

        // Heuristic: check if descriptions imply ordering (e.g. 0/1/2 or bad/medium/good)
        // Flag if array has duplicates (violates strict differentiation)
        const seen = new Set<string>();
        for (const it of items) {
          if (seen.has(it)) {
            findings.push({
              checkId: "C-05",
              severity: "flaw",
              location: `${file}`,
              message: `Duplicate level description '${it}' in score criteria (levels must be distinct)`,
            });
          }
          seen.add(it);
        }
      }
      return findings;
    },
  },
  {
    id: "C-06",
    severity: "defect",
    description: "Instrument registry parity (scenario criteria match instrument declaration)",
    detect(content: string, instId?: string, file: string = "<inline>"): Finding[] {
      const findings: Finding[] = [];
      if (!instId) return [];
      const reg = INSTRUMENTS[instId];
      if (
        reg &&
        "criteria" in reg &&
        Array.isArray((reg as { criteria?: readonly string[] }).criteria)
      ) {
        const criteriaList = (reg as { criteria: readonly string[] }).criteria;
        const found = content.match(/criteria:\s*\{([^}]+)\}/s);
        if (found) {
          const keys = (found[1].match(/\b([a-zA-Z_]\w*):/g) || []).map((k) => k.replace(":", ""));
          for (const k of criteriaList) {
            if (!keys.includes(k)) {
              findings.push({
                checkId: "C-06",
                severity: "defect",
                location: `${file}`,
                message: `Instrument '${instId}' registry expects criterion '${k}' but scenario does not define it`,
              });
            }
          }
        }
      }
      return findings;
    },
  },
];

// --- Engine ---

export function lintCriteria(
  content: string,
  { instrumentId, filepath = "<inline>" }: LintCriteriaOptions = {},
): Finding[] {
  const findings: Finding[] = [];
  for (const check of CRITERIA_CHECKS) {
    findings.push(...check.detect(content, instrumentId, filepath));
  }
  return findings;
}

export function lintCriteriaFile(
  filepath: string,
  options: LintCriteriaFileOptions = {},
): Finding[] {
  const content = readFileSync(filepath, "utf-8");
  const instId = options.instrumentId || inferInstrumentId(filepath);
  return lintCriteria(content, { instrumentId: instId, filepath });
}

function inferInstrumentId(filepath: string): string | undefined {
  const name = basename(filepath, ".json");
  const parts = name.split(/[-_.]/);
  for (const key of Object.keys(INSTRUMENTS)) {
    if (parts.includes(key) || name.includes(key)) return key;
  }
  return undefined;
}

// --- CLI ---

const isMain =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const { values, positionals } = parseArgs({
    options: {
      file: { type: "string", short: "f" },
      dir: { type: "string", short: "d" },
      instrument: { type: "string", short: "i" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  if (values.help) {
    console.log(`Usage: node criteria-lint.ts [options] [files...]
Options:
  -f, --file <path>        Lint a single scenario/criteria file
  -d, --dir <path>         Lint all files in a directory
  -i, --instrument <id>    Instrument ID for registry parity check
  --json                   Output findings as JSON
  -h, --help               Show this help`);
    process.exit(0);
  }

  const files: string[] = [];
  if (values.file) files.push(values.file);
  if (values.dir) {
    const dirPath = resolve(values.dir);
    if (existsSync(dirPath)) {
      for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
        if (
          entry.isFile() &&
          (entry.name.endsWith(".json") || entry.name.endsWith(".js") || entry.name.endsWith(".ts"))
        ) {
          files.push(join(dirPath, entry.name));
        }
      }
    }
  }
  files.push(...positionals);

  if (files.length === 0) {
    console.error("Error: No files specified. Use -f, -d, or provide file paths.");
    process.exit(1);
  }

  const findings: Finding[] = [];
  for (const f of files) {
    findings.push(...lintCriteriaFile(f, { instrumentId: values.instrument }));
  }

  const v = verdict("criteria-lint", findings, {
    metadata: {
      filesEvaluated: files.length,
      checkCount: CRITERIA_CHECKS.length,
    },
  });

  if (values.json) {
    console.log(JSON.stringify(v, null, 2));
  } else {
    console.log(
      `Criteria Lint: ${v.verdict.toUpperCase()} (${v.findings.length} findings across ${files.length} file(s))`,
    );
    for (const f of v.findings) {
      console.log(`  [${f.severity.toUpperCase()}] ${f.checkId}: ${f.message}`);
      console.log(`    at ${f.location}`);
    }
  }

  process.exit(v.findings.some((f) => f.severity === "defect") ? 1 : 0);
}
