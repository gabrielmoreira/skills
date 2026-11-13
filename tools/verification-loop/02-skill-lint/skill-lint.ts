/**
 * Phase 2 - skill lint.
 *
 * Spec: 02-skill-lint/PSEUDO.md (stages A-D). License: the SKILL.md smells
 * study (arXiv:2607.01456) for the smell classes; the audit's finding that
 * skills fail by calibration, not by prose, for the framing.
 *
 * Flow: static tier (plain predicates, zero cost) -> one Jev battery over
 * SKILL.md for the six semantic smells -> routing + verification questions ->
 * one Jev call per rule file for failability (B4). Every finding cites its
 * location; report-only.
 *
 *   node 02-skill-lint/skill-lint.ts --skill <name>
 */
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  assertCanVote,
  assembleState,
  jev,
  readText,
  verdict,
  type Finding,
  type JevAnswer,
  type JevQuestion,
  type JevDeps,
} from "../shared/index.ts";

/** A scenario as this phase reads it: only the fields coverage depends on. */
export type RuleScenario = { id?: string; type?: string };
export type RuleFiles = Record<string, string>;
export type RuleScenarios = Record<string, RuleScenario[]> | null;

export type SkillInput = {
  skillName: string;
  skill: string;
  ruleFiles?: RuleFiles;
  ruleScenarios?: RuleScenarios;
  entryExists?: boolean;
  markdownFiles?: Record<string, string>;
  referenceExists?: Record<string, boolean>;
};

export type SkillLintDeps = JevDeps & { conflicts?: boolean };

const SMELLS = "skill-lint/smells";
const ROUTING = "skill-lint/routing-verification";
const VERIFIABILITY = "skill-lint/verifiability";
const COHERENCE_INSTRUMENT = "skill-lint/coherence";
const FLAG = 0.75;

// ---------------------------------------------------------- static tier (B0)

type FrontmatterResult = {
  fields: Record<string, string>;
  body: string;
  error?: { line: number; detail: string };
};

function scalar(value: string): { value: string; error?: string } {
  if (value.startsWith('"') || value.startsWith("'")) {
    const quote = value[0]!;
    const end = value.match(quote === '"' ? /^"(?:[^"\\]|\\.)*"/ : /^'(?:[^']|'')*'/);
    if (!end || !/^(?:\s+#.*)?$/.test(value.slice(end[0].length)))
      return { value, error: "unterminated quote or trailing scalar content" };
    return { value: end[0].slice(1, -1).replaceAll("''", "'") };
  }
  if (value.startsWith("[")) {
    const items: string[] = [];
    let quote = "";
    let depth = 0;
    let start = 1;
    let closed = false;
    for (let i = 1; i < value.length; i++) {
      const char = value[i]!;
      if (quote) {
        if (char === "\\" && quote === '"') i++;
        else if (char === quote) quote = "";
        continue;
      }
      if ((char === '"' || char === "'") && !value.slice(start, i).trim()) quote = char;
      else if (char === "[") depth++;
      else if (char === "]" && depth > 0) depth--;
      else if (char === "," && depth === 0) {
        items.push(value.slice(start, i).trim());
        start = i + 1;
      } else if (char === "]" && depth === 0) {
        if (value.slice(start, i).trim()) items.push(value.slice(start, i).trim());
        if (!/^(?:\s+#.*)?$/.test(value.slice(i + 1))) break;
        closed = true;
        break;
      }
    }
    if (!closed || quote) return { value, error: "unclosed flow sequence" };
    for (const item of items) {
      const parsed = scalar(item);
      if (parsed.error) return { value, error: parsed.error };
    }
    return { value };
  }
  const plain = value.replace(/\s+#.*$/, "").trim();
  if (/^[`@|>%&*!{}\],]/.test(plain) || /:\s/.test(plain))
    return { value, error: "unsupported or malformed plain scalar" };
  return { value: plain };
}

function frontmatter(text: string): FrontmatterResult {
  const fields: Record<string, string> = {};
  if (!/^---(?:[ \t]*\r?\n|$)/.test(text)) return { fields, body: text };
  const block = text.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  const fail = (line: number, detail: string): FrontmatterResult => ({
    fields,
    body: text,
    error: { line, detail },
  });
  if (!block) return fail(1, "frontmatter has no closing delimiter");
  const lines = block[1]!.split(/\r?\n/);
  const keyPattern = /^([A-Za-z_][\w-]*):(?:[ \t]+(.*))?$/;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!;
    if (!raw.trim() || raw.trimStart().startsWith("#")) continue;
    const pair = raw.match(keyPattern);
    if (!pair) return fail(i + 2, "expected an unindented key: value");
    const key = pair[1]!;
    if (Object.hasOwn(fields, key)) return fail(i + 2, `duplicate key ${key}`);
    const value = (pair[2] ?? "").trim();
    const children: string[] = [];
    if (value === "" || /^[|>][-+]?\d*$/.test(value)) {
      while (i + 1 < lines.length && (!lines[i + 1]!.trim() || /^\s/.test(lines[i + 1]!))) {
        const child = lines[++i]!;
        if (/^ *\t/.test(child)) return fail(i + 2, "tab indentation is forbidden");
        children.push(child.trim());
      }
      if (value) fields[key] = children.join(value.startsWith(">") ? " " : "\n").trim();
      else {
        const content = children.filter(Boolean);
        const sequence = content.every((child) => child.startsWith("- "));
        const mapping = content.every((child) => keyPattern.test(child));
        if (!sequence && !mapping) return fail(i + 2, `unsupported block under ${key}`);
        const seen = new Set<string>();
        for (const child of content) {
          const pair = child.match(keyPattern);
          if (!sequence && pair) {
            if (seen.has(pair[1]!)) return fail(i + 2, `duplicate nested key ${pair[1]}`);
            seen.add(pair[1]!);
          }
          const parsed = scalar(sequence ? child.slice(2).trim() : (pair?.[2] ?? "").trim());
          if (parsed.error) return fail(i + 2, parsed.error);
        }
        fields[key] = content.join("\n");
      }
    } else {
      const parsed = scalar(value);
      if (parsed.error) return fail(i + 2, parsed.error);
      fields[key] = parsed.value;
    }
  }
  return { fields, body: text.slice(block[0].length) };
}

export function parseFrontmatter(text: string): Record<string, string> {
  return frontmatter(text).fields;
}

export function ruleReferences(text: string): string[] {
  return [
    ...new Set(
      [...text.matchAll(/(?<![\w/-])(?:skill:\/\/)?((?:[a-z0-9-]+\/)*rules\/[a-z0-9-]+\.md)/g)].map(
        (match) => match[1]!,
      ),
    ),
  ];
}

function fenceContent(body: string): { prose: string; unclosed: boolean } {
  const prose: string[] = [];
  let fence = "";
  for (const line of body.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (!fence) {
      if (marker && (marker[1]![0] !== "`" || !marker[2]!.includes("`"))) fence = marker[1]!;
      else prose.push(line);
    } else if (
      marker &&
      marker[1]![0] === fence[0] &&
      marker[1]!.length >= fence.length &&
      !marker[2]!.trim()
    )
      fence = "";
  }
  return { prose: prose.join("\n"), unclosed: Boolean(fence) };
}

// A rule is well covered when its scenarios exercise more than one intent:
// behavioral (follow it), counterscenario (over-application hurts), adversarial
// (temptation state). Missing types are typed gaps, not a binary gap.
const EXPECTED_RULE_TYPES = ["behavioral", "counterscenario", "adversarial"];

export function coverageFindings(
  ruleFiles: RuleFiles,
  ruleScenarios: RuleScenarios,
  scenarioTypes: Record<string, string> = {},
): Finding[] {
  const out: Finding[] = [];
  if (!ruleScenarios) return out;
  for (const name of Object.keys(ruleFiles)) {
    const scenarios = ruleScenarios[name] ?? [];
    if (!scenarios.length) continue;
    const present = new Set(
      scenarios.map(
        (scenario) => scenarioTypes[scenario.id ?? ""] ?? scenario.type ?? "behavioral",
      ),
    );
    const missing = EXPECTED_RULE_TYPES.filter((type) => !present.has(type));
    if (missing.length)
      out.push({
        checkId: "COVERAGE_MISSING_TYPE",
        severity: "flaw",
        location: `rules/${name}`,
        detail: `missing scenario types: ${missing.join(", ")}`,
        kind: "static",
      });
  }
  return out;
}

const HEDGES = [
  /\bconsider (?:using|adding|making|whether|the)\b/i,
  /\byou (?:may|might) want to\b/i,
  /\bit is recommended\b/i,
  /\bwhere appropriate\b/i,
  /\bas needed\b/i,
  /\btry to\b/i,
  /\bif possible\b/i,
  /\bgenerally speaking\b/i,
];

const VENDOR_PATTERNS = [
  ...[
    "jenkins",
    "circleci",
    "circle ci",
    "travis ci",
    "teamcity",
    "buildkite",
    "github actions",
    "gitlab ci",
    "azure pipelines",
    "azure devops",
    "bitbucket pipelines",
    "appveyor",
    "spinnaker",
    "argocd",
    "argo cd",
    "drone ci",
    "codebuild",
    "codepipeline",
    "cloudbuild",
  ].map((name) => ({ name, pattern: new RegExp(name) })),
  ...[
    "github",
    "gitlab",
    "bitbucket",
    "atlassian",
    "jira",
    "confluence",
    "slack",
    "notion",
    "linear.app",
    "asana",
    "trello",
    "google",
    "microsoft",
    "amazon",
    "aws",
    "azure",
    "meta",
    "facebook",
    "apple",
    "netflix",
    "uber",
    "airbnb",
    "spotify",
    "stripe",
    "shopify",
    "oracle",
    "salesforce",
    "vercel",
    "netlify",
    "cloudflare",
    "datadog",
    "sentry",
    "splunk",
    "newrelic",
    "pagerduty",
    "openai",
    "anthropic",
    "claude",
    "copilot",
    "cursor",
  ].map((name) => ({
    name,
    pattern: new RegExp(`(?:^|[^a-z0-9.-])${name.replace(/\./g, "\\.")}(?:[^a-z0-9-]|$)`),
  })),
];

function demarcations(text: string): string[] {
  const start = text.search(/^Decision:/m);
  if (start < 0) return [];
  const rest = text.slice(start);
  const end = rest.search(/^Use when:/m);
  const block = end < 0 ? rest : rest.slice(0, end);
  return [
    ...new Set(
      [...block.matchAll(/(?:([a-z0-9-]+)\/)?rules\/([a-z0-9-]+)\.md/g)]
        .filter((match) => !match[1])
        .map((match) => `rules/${match[2]}.md`),
    ),
  ];
}

export function staticFindings({
  skillName,
  skill,
  ruleFiles = {},
  entryExists = true,
  markdownFiles = {},
  referenceExists = {},
}: SkillInput): Finding[] {
  const out: Finding[] = [];
  const add = (
    checkId: string,
    location: string,
    detail?: string,
    severity: Finding["severity"] = "defect",
  ) => out.push({ checkId, location, detail, severity, kind: "static" });
  if (!entryExists) {
    add("MISSING_SKILL_ENTRY", "SKILL.md", "installed entry is absent");
    return out;
  }
  const parsed = frontmatter(skill);
  if (!parsed.fields.name) add("MISSING_NAME", "SKILL.md frontmatter");
  if (!parsed.fields.description) add("MISSING_DESCRIPTION", "SKILL.md frontmatter");
  else if (parsed.fields.description.length > 1024)
    add(
      "DESCRIPTION_TOO_LONG",
      "SKILL.md frontmatter",
      `${parsed.fields.description.length} chars`,
    );
  else if (parsed.fields.description.length > 700)
    add(
      "DESCRIPTION_OVER_CEILING",
      "SKILL.md frontmatter",
      `${parsed.fields.description.length} chars (ceiling 700)`,
      "flaw",
    );
  if (parsed.fields.name && parsed.fields.name !== skillName)
    add("NAME_MISMATCH", "SKILL.md frontmatter", `${parsed.fields.name} != ${skillName}`);
  if (/(?:[A-Za-z]:\\|\\\\)[^\s"'`]+/.test(parsed.body)) add("BP", "SKILL.md");
  const entryLines = parsed.body.replace(/\r?\n$/, "").split(/\r?\n/).length;
  if (entryLines >= 160)
    add("SKILL_BODY_TOO_LONG", "SKILL.md", `${entryLines} body lines (limit 160)`, "flaw");
  const entryBytes = Buffer.byteLength(skill, "utf8");
  if (entryBytes >= 20_000)
    add("SKILL_FILE_TOO_LARGE", "SKILL.md", `${entryBytes} bytes (limit 20000)`, "flaw");
  const rules = Object.fromEntries(
    Object.entries(ruleFiles).map(([name, text]) => [
      name.startsWith("rules/") ? name : `rules/${name}`,
      text,
    ]),
  );
  const local = (ref: string) =>
    ref.startsWith(`${skillName}/`) ? ref.slice(skillName.length + 1) : ref;
  const routed = new Set(ruleReferences(parsed.body).map(local));
  if (
    /^\|.*(rules\/[a-z0-9-]+\.md|INDEX\.md)/m.test(skill) &&
    !/\*\*Default stance[^*]{0,60}\*\*/.test(skill)
  )
    add(
      "MISSING_DEFAULT_STANCE",
      "SKILL.md",
      "gate has no literal bold Default stance label",
      "flaw",
    );
  for (const [index, line] of skill.split("\n").entries()) {
    const row = line.match(
      /^\|\s*(.+?)\s*\|\s*(?:`(?:skill:\/\/)?([a-z0-9/-]*(?:rules\/[a-z0-9-]+\.md|INDEX\.md))`|(§\s*\d+[^|]*))\s*\|$/,
    );
    if (!row) continue;
    const alternatives = row[1]!.split(/;|\u2014/).filter((part) => part.trim()).length;
    if (alternatives > 8)
      add(
        "GATE_ROW_TOO_DENSE",
        `SKILL.md:${index + 1}`,
        `${row[2] ?? row[3]} packs ${alternatives} alternatives (density proxy)`,
        "flaw",
      );
  }
  for (const [path, text] of Object.entries(rules)) {
    if (!routed.has(path))
      add("UNROUTED_RULE", path, "not referenced by entry gate or prose", "flaw");
    if (!/\S/.test(text)) add("EMPTY_RULE", path);
    const ruleInput = frontmatter(text);
    const metadata = ruleInput.fields;
    const missing = ["id", "owner", "canonical", "severity", "references"].filter(
      (key) => !Object.hasOwn(metadata, key) || metadata[key] === "",
    );
    const identity = [];
    if (ruleInput.error) identity.push(`invalid frontmatter: ${ruleInput.error.detail}`);
    const stem = path.replace(/^rules\//, "").replace(/\.md$/, "");
    if (metadata.id && !metadata.id.endsWith(`.${stem}`)) identity.push(`id must end in .${stem}`);
    if (metadata.id && metadata.owner && !metadata.id.startsWith(`${metadata.owner}.`))
      identity.push("id must be prefixed by owner");
    if (metadata.owner && metadata.owner !== skillName)
      identity.push(`owner must equal ${skillName}`);
    if (missing.length || identity.length)
      add(
        "RULE_METADATA_INVALID",
        path,
        [...(missing.length ? [`missing ${missing.join(", ")}`] : []), ...identity].join("; "),
        "flaw",
      );
    const blocks = ["Decision:", "Use when:", "Do:", "Avoid:", "Verify:"];
    const positions = blocks.map((block) =>
      text.indexOf(block) < 0 ? -1 : text.search(new RegExp(`^${block}`, "m")),
    );
    const shape = blocks
      .filter((_, index) => positions[index]! < 0)
      .map((block) => `missing ${block}`);
    if (!shape.length) {
      for (let index = 1; index < positions.length; index++)
        if (positions[index]! < positions[index - 1]!)
          shape.push(`${blocks[index]} precedes ${blocks[index - 1]}`);
      for (const optional of ["Exceptions:", "Example"]) {
        const position = text.search(new RegExp(`^${optional}`, "m"));
        if (position >= 0 && (position < positions[3]! || position > positions[4]!))
          shape.push(`${optional} outside Avoid/Verify window`);
      }
    }
    if (shape.length) add("RULE_BLOCKS_INVALID", path, shape.join("; "), "flaw");
    for (const target of demarcations(text)) {
      if (target !== path && !demarcations(rules[target] ?? "").includes(path))
        add(
          "UNRECIPROCATED_DEMARCATION",
          path,
          `${target} does not name this rule back in Decision`,
          "flaw",
        );
    }
    if (/\bPASS\b/.test(text))
      add("RULE_STATUS_CLAIM", path, "literal PASS token (status-claim proxy)", "flaw");
    const body = frontmatter(text).body;
    const { prose } = fenceContent(body);
    const lines = prose.replace(/\r?\n$/, "").split(/\r?\n/).length;
    const words = prose.split(/\s+/).filter(Boolean).length;
    const total = body.split(/\s+/).filter(Boolean).length;
    const proseBudget = skillName.startsWith("authoring-") ? 520 : 450;
    const readBudget = skillName.startsWith("authoring-") ? 690 : 600;
    if (lines > 70) add("RULE_TOO_LONG", path, `${lines} prose lines (limit 70)`, "flaw");
    if (words >= proseBudget)
      add("RULE_PROSE_TOO_LONG", path, `${words} prose words (limit ${proseBudget})`, "flaw");
    if (total >= readBudget)
      add("RULE_READ_TOO_LONG", path, `${total} words read (limit ${readBudget})`, "flaw");
  }
  for (const [path, text] of Object.entries(rules)) {
    const prose = text
      .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
      .replace(/```[\s\S]*?```/g, "")
      .toLowerCase();
    for (const { name, pattern } of VENDOR_PATTERNS) {
      if (pattern.test(prose))
        add("RULE_VENDOR_COUPLING", path, `legacy portability blacklist: ${name}`);
    }
  }
  for (const [path, text] of Object.entries({ ...markdownFiles, "SKILL.md": skill, ...rules })) {
    const parsed = frontmatter(text);
    if (parsed.error)
      add("INVALID_FRONTMATTER", `${path}:${parsed.error.line}`, parsed.error.detail);
    if (fenceContent(parsed.body).unclosed) add("UNBALANCED_FENCE", path);
    if (path === "SKILL.md" || Object.hasOwn(rules, path)) {
      for (const [index, line] of text
        .replace(/```[\s\S]*?```/g, "")
        .split(/\r?\n/)
        .entries()) {
        for (const pattern of HEDGES) {
          const match = line.match(pattern);
          if (match)
            add(
              "HEDGED_GUIDANCE",
              `${path}:${index + 1}`,
              `legacy lexical proxy: ${match[0]}`,
              "flaw",
            );
        }
      }
    }
    for (const ref of ruleReferences(text)) {
      const target = local(ref);
      const exists = target.startsWith("rules/")
        ? Object.hasOwn(rules, target)
        : referenceExists[ref];
      if (exists === false) add("UNRESOLVED_RULE_REFERENCE", path, ref);
    }
  }
  return out;
}

// ------------------------------------------------------- semantic batteries

const SMELL_BATTERY = {
  undelegated_detail: {
    type: "noul",
    instructions:
      "The skill body embeds low-level implementation detail (exact commands, file paths, data formats) that the agent could delegate or look up at execution time instead of carrying in the skill",
  },
  rationalization_loophole: {
    type: "noul",
    instructions:
      "The skill contains an escape clause that lets the agent skip a required step without evidence -- a permission to decide the step does not apply, with no observable condition attached",
  },
  no_validation_step: {
    type: "noul",
    instructions:
      "Nowhere does the skill direct the agent to verify its work against an observable check before considering the task done",
  },
  missing_decision_tree: {
    type: "noul",
    instructions:
      "The skill prescribes one path for a situation that has materially different branches; a reader in the un-described branch must invent procedure",
  },
  buried_gotcha: {
    type: "noul",
    instructions:
      "A critical failure mode is stated, but placed where a reader following the main flow would not encounter it before the step it guards",
  },
  context_bloat: {
    type: "noul",
    instructions:
      "The body carries reference material (tables, exhaustive enumerations, background) that a reader only needs in rare cases, and that belongs in a linked file loaded on demand",
  },
};

const ROUTING_BATTERY = {
  activation_adequacy: {
    type: "noul",
    instructions:
      "A router holding only this description could not tell when NOT to load this skill: the description names what the skill is but omits the situations where it should be declined",
  },
  no_verification_loop: {
    type: "noul",
    instructions:
      "Across the whole skill, the agent is never asked to check its own work against an observable result; the skill would let a plausible-looking failure pass as success",
  },
  no_conflict_precedence: {
    type: "noul",
    instructions:
      "The skill contains multiple rules that could apply to the same situation but never says which wins when two of them conflict or cannot both be satisfied; a reader facing the collision must invent the precedence",
  },
};

const VERIFIABILITY_Q = {
  type: "noul",
  instructions:
    "This rule does not name any observable production change or behavior that would fail it: a reader could not construct the failing case the rule exists to prevent",
};

const COHERENCE_Q = {
  type: "noul",
  instructions:
    "The scenario expectations do not test the requirement this rule states: they grade a different aspect or a loose paraphrase, so an agent could follow the rule and still fail the scenarios, or violate the rule and pass them. Answer no when the must and mustNot items do exercise what the rule requires",
};

export function smellQuestions() {
  return SMELL_BATTERY;
}
export function routingQuestions() {
  return ROUTING_BATTERY;
}

type BatteryResult = { answers: Record<string, JevAnswer>; unknown: string[] };

async function askBattery(
  state: string,
  questions: Record<string, JevQuestion>,
  instrument: string,
  deps: JevDeps,
): Promise<BatteryResult> {
  try {
    return { answers: await jev(state, questions, deps), unknown: [] };
  } catch (cause) {
    const error = cause as Error & { code?: string };
    return { answers: {}, unknown: [`${instrument}: ${error.code}: ${error.message}`] };
  }
}

export async function lintSkill(
  { skillName, skill, ruleFiles = {}, ruleScenarios = null }: SkillInput,
  deps: SkillLintDeps = {},
) {
  const regSmells = assertCanVote(SMELLS);
  assertCanVote(ROUTING);
  assertCanVote(VERIFIABILITY);
  assertCanVote(COHERENCE_INSTRUMENT);
  const meta = { skill: skillName, status: regSmells.status, model: deps.model ?? "jev-latest" };
  const findings: Finding[] = [
    ...coverageFindings(ruleFiles, ruleScenarios),
    ...staticFindings({ skillName, skill, ruleFiles }),
  ];
  const unknown: string[] = [];

  const skillState = assembleState({ skill: skillName, text: skill });
  const smells = await askBattery(skillState, SMELL_BATTERY, SMELLS, deps);
  unknown.push(...smells.unknown);
  for (const id of Object.keys(SMELL_BATTERY)) {
    const probability = smells.answers[id]?.noul;
    if (typeof probability !== "number") {
      unknown.push(`${SMELLS}/${id}: no answer`);
      continue;
    }
    if (probability >= FLAG)
      findings.push({
        checkId: `SMELL_${id.toUpperCase()}`,
        severity: "flaw",
        probability,
        location: "SKILL.md",
        kind: "semantic",
      });
  }

  const routing = await askBattery(skillState, ROUTING_BATTERY, ROUTING, deps);
  unknown.push(...routing.unknown);
  for (const id of Object.keys(ROUTING_BATTERY)) {
    const probability = routing.answers[id]?.noul;
    if (typeof probability !== "number") {
      unknown.push(`${ROUTING}/${id}: no answer`);
      continue;
    }
    if (probability >= FLAG)
      findings.push({
        checkId:
          id === "activation_adequacy"
            ? "ACTIVATION_INADEQUATE"
            : id === "no_conflict_precedence"
              ? "NO_CONFLICT_PRECEDENCE"
              : "NO_VERIFICATION_LOOP",
        severity: "flaw",
        probability,
        location: "SKILL.md",
        kind: "semantic",
      });
  }

  for (const [name, text] of Object.entries(ruleFiles)) {
    const scenarios = ruleScenarios?.[name] ?? [];
    const questions: Record<string, JevQuestion> = { failable: VERIFIABILITY_Q };
    const state: { rule: string; text: string; scenarios?: RuleScenario[] } = { rule: name, text };
    if (scenarios.length) {
      questions.coherent = COHERENCE_Q;
      state.scenarios = scenarios;
    } else if (ruleScenarios) {
      findings.push({
        checkId: "COVERAGE_GAP",
        severity: "flaw",
        location: `rules/${name}`,
        detail: "no eval scenario names this rule",
        kind: "static",
      });
    }
    const asked = await askBattery(
      assembleState(state),
      questions,
      scenarios.length ? COHERENCE_INSTRUMENT : VERIFIABILITY,
      deps,
    );
    unknown.push(...asked.unknown);
    const failable = asked.answers.failable?.noul;
    if (typeof failable !== "number") {
      unknown.push(`${VERIFIABILITY}/${name}: no answer`);
    } else if (failable >= FLAG) {
      findings.push({
        checkId: "RULE_UNVERIFIABLE",
        severity: "flaw",
        probability: failable,
        location: `rules/${name}`,
        kind: "semantic",
      });
    }
    const coherent = asked.answers.coherent?.noul;
    if (scenarios.length) {
      if (typeof coherent !== "number") {
        unknown.push(`${COHERENCE_INSTRUMENT}/${name}: no answer`);
      } else if (coherent >= FLAG) {
        findings.push({
          checkId: "RULE_SCENARIO_INCOHERENT",
          severity: "flaw",
          probability: coherent,
          location: `rules/${name}`,
          detail: `${scenarios.length} scenario(s) checked against the rule text`,
          kind: "semantic",
        });
      }
    }
  }

  if (Object.keys(ruleFiles).length >= 2 && deps.conflicts !== false) {
    const conflicts = await conflictScreen(ruleFiles, deps);
    findings.push(...conflicts.findings);
    unknown.push(...conflicts.unknown);
  }

  const semantic = findings.some((finding) => finding.kind === "semantic");
  const answered = smells.unknown.length === 0 && routing.unknown.length === 0;
  return verdict("skill-lint", findings, {
    verdict: unknown.length && !semantic && !answered ? "unknown" : semantic ? "finding" : "clean",
    unknown,
    metadata: meta,
  });
}

// ------------------------------------------------------------------- CLI

import { pathToFileURL } from "node:url";
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf("--skill");
  if (i < 0) {
    console.error("usage: skill-lint.ts --skill <name>  (cwd = repo root)");
    process.exit(1);
  }
  const skillName = process.argv[i + 1]!;
  const dir = join("skills", skillName);
  const skill = await readText(join(dir, "SKILL.md"));
  const ruleFiles: RuleFiles = {};
  try {
    for (const file of await readdir(join(dir, "rules")))
      if (file.endsWith(".md")) ruleFiles[file] = await readText(join(dir, "rules", file));
  } catch {} // a skill without a rules/ directory is normal
  console.log(JSON.stringify(await lintSkill({ skillName, skill, ruleFiles }), null, 2));
}

// ------------------------------------------------- rule conflict screen (B5)
// KNOWN LIMIT, inherited: the pair-battery class failed to reproduce its
// discrimination under model drift (jev-audit 2026-09-10, 0.86-0.95 coexist
// on defective text). Screen-only: a finding is "read both rules" advice,
// never a verdict. Candidate pairs are chosen deterministically (shared
// content words, modal opposition), capped.

const CONFLICTS = "skill-lint/rule-conflicts";

const STOP = new Set(
  "the a an and or of to in for with this that these those it is are be been was were not no if when your you their its they them as on by at from into than then so such which what who how why can could should would may might must will shall do does did done same other another more most less least each every any all some both rule rules".split(
    " ",
  ),
);

export type ConflictPair = { a: string; b: string; score: number; shared: string[] };

export function conflictCandidates(ruleFiles: RuleFiles, cap = 25): ConflictPair[] {
  const wordsOf = (text: string): string[] => [
    ...new Set(
      text
        .toLowerCase()
        .match(/[a-z][a-z'-]+/g)
        ?.filter((word) => word.length > 3 && !STOP.has(word)) ?? [],
    ),
  ];
  const forbids = (text: string): boolean =>
    /\b(must not|never|do not|don't|forbidden|only if|only when)\b/i.test(text);
  const allows = (text: string): boolean =>
    /\b(may|can |allowed|exception|optional|if needed|alternatively)\b/i.test(text);
  const entries = Object.entries(ruleFiles);
  const scored: ConflictPair[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [a, textA] = entries[i]!;
      const [b, textB] = entries[j]!;
      const shared = wordsOf(textA).filter((word) => textB.toLowerCase().includes(word));
      const modalOpposition =
        (forbids(textA) && allows(textB)) || (allows(textA) && forbids(textB));
      if (!modalOpposition && shared.length < 3) continue;
      scored.push({ a, b, score: shared.length + (modalOpposition ? 10 : 0), shared });
    }
  }
  return scored.sort((x, y) => y.score - x.score).slice(0, cap);
}

const CONFLICT_Q = {
  type: "noul",
  instructions:
    "These two rules conflict: an agent cannot follow both at the same time in a realistic situation, because satisfying one requires violating the other. Answer no when the two rules govern different aspects or are jointly satisfiable",
};

export async function conflictScreen(
  ruleFiles: RuleFiles,
  deps: JevDeps = {},
): Promise<{ findings: Finding[]; unknown: string[]; calls: number; pairs: number }> {
  assertCanVote(CONFLICTS);
  const findings: Finding[] = [];
  const unknown: string[] = [];
  let calls = 0;
  const pairs = conflictCandidates(ruleFiles);
  for (const pair of pairs) {
    let answers: Record<string, JevAnswer> = {};
    try {
      answers = await jev(
        assembleState({
          ruleA: { name: pair.a, text: ruleFiles[pair.a] },
          ruleB: { name: pair.b, text: ruleFiles[pair.b] },
        }),
        { conflict: CONFLICT_Q },
        deps,
      );
      calls++;
    } catch (cause) {
      const error = cause as Error & { code?: string };
      unknown.push(`${CONFLICTS}/${pair.a}+${pair.b}: ${error.code}: ${error.message}`);
      continue;
    }
    const probability = answers.conflict?.noul;
    if (typeof probability !== "number") {
      unknown.push(`${CONFLICTS}/${pair.a}+${pair.b}: no answer`);
      continue;
    }
    if (probability >= FLAG)
      findings.push({
        checkId: "RULE_CONFLICT",
        severity: "note",
        probability,
        location: `${pair.a} + ${pair.b}`,
        detail: "screen-level; read both rules",
        kind: "semantic",
      });
  }
  return { findings, unknown, calls, pairs: pairs.length };
}
