/**
 * Phase 2 - skill lint.
 *
 * Spec: 02-skill-lint/PSEUDO.md (stage A). Plain predicates over SKILL.md and
 * its rule files, zero model cost. Every finding cites its location;
 * report-only. The semantic stages B-E are specified and not implemented.
 */
import { type Finding } from "../shared/index.ts";

export type RuleFiles = Record<string, string>;

export type SkillInput = {
  skillName: string;
  skill: string;
  ruleFiles?: RuleFiles;
  entryExists?: boolean;
  markdownFiles?: Record<string, string>;
  referenceExists?: Record<string, boolean>;
};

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

/**
 * The change-review rules each hold a whole review category, so the reviewer
 * opens one file per concern. Their obligation lists alone pass 450 words and
 * could not be cut without losing obligations (d5cdb65). The limit sits just
 * above the longest one, so none of them can grow unnoticed.
 */
function ruleBudget(skillName: string): { prose: number; read: number } {
  if (skillName === "evidence-backed-review") return { prose: 1050, read: 1100 };
  if (skillName.startsWith("authoring-")) return { prose: 520, read: 690 };
  return { prose: 450, read: 600 };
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
    const { prose: proseBudget, read: readBudget } = ruleBudget(skillName);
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
