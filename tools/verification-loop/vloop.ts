#!/usr/bin/env node
/**
 * The one public executable of the verification loop.
 *
 * Spec: 06-loop/PSEUDO.md ("Public CLI"). Every command validates its inputs
 * before it can spend a model call, writes one validated JSON result, and
 * renders the report from that same result. There is no plugin framework: a
 * literal command map calls phase functions directly.
 *
 *   vloop lint        <selector...>
 *   vloop verify      <selector...>
 *   vloop standardize <selector...> [--write]
 *   vloop evaluate    <selector...> [--model m] [--samples n] [--timeout s]
 *   vloop judge       --file <run.json>
 *   vloop compare     <selector...> [--baseline-ref HEAD] [--candidate-ref worktree]
 *   vloop optimize    <selector...> [--budget n] [--write]
 *   vloop report      [--metrics <dir>] [--file <compare.run.json>]
 */
import { cp, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import {
  aggregateMetrics,
  loadMetrics,
  normalizeCriterion,
  ompRun,
  preflightOmpModel,
  readValidatedJson,
  recordRun,
  renderMetricsReport,
  resolveOmpModel,
  judgeIdentity,
  judgeIsDecisive,
  DEFAULT_MODEL,
  scratchDir,
  selectTargets,
  validated,
  verdict,
  writeRunReport,
  writeValidatedJson,
  type Finding,
  type JevDeps,
  type Run,
  type Scenario,
  type Target,
  type VerifierControlObservation,
} from "./shared/index.ts";
import { lintCriteria } from "./01-criteria-lint/criteria-lint.ts";
import {
  staticFindings as skillFindings,
  ruleReferences,
  type SkillInput,
} from "./02-skill-lint/skill-lint.ts";
import { lintPrompt } from "./03-prompt-lint/prompt-lint.ts";
import { staticFindings as evalFindings, observeScenarioFiles } from "./04-eval-lint/eval-lint.ts";
import { judgeScenarioSample } from "./05-result-judging/result-judging.ts";
import {
  loadEvalManifest,
  loadSkillBundle,
  scenariosFor,
  type SkillBundle,
} from "./06-loop/bundle.ts";
import { coverageOf, LABELS } from "./06-loop/coverage.ts";
import {
  compareRun,
  evaluateTargets,
  materializeArm,
  runPairedBaseline,
  type Judge,
  type EvaluateDeps,
  type Preload,
} from "./06-loop/paired-baseline.ts";

const USAGE = `Usage: vloop <command> [selectors...] [options]

Commands:
  lint         Static checks over skills, rules, prompts, and eval criteria
  verify       lint plus every contract the repository stores
  standardize  Rewrite eval manifests from the files on disk [--write]
  evaluate     Run scenarios against targets [--model m] [--samples n] [--timeout s]
  judge        Score the concluded answers of a stored run [--file run.json]
  compare      Paired before/after run [--baseline-ref HEAD] [--candidate-ref worktree]
  optimize     Propose skill revisions and keep only a measured improvement [--budget n] [--write]
  report       Aggregate metric records into the state report

Selectors:
  skill:<name>        one skill
  rule:<skill>/<path> one rule
  group:<name>        every skill whose manifest declares the group
  all                 every skill

Options:
  --out <dir>      where the result and report are written
  --root <dir>     skills root (default: skills)
  --model <m>      exact OMP selector or a provider shorthand
  --samples <n>    samples per arm
  --concurrency <n> samples run at once within an arm, never two of one task (default 1)
  --force          generate every sample even when an identical run is cached (evaluate/compare)
  --timeout <s>    seconds per run
  --scenario <id>  run only this scenario id
  --partition <p> development (default) or confirmation (evaluate/compare/optimize)
  --thinking <l>   generator thinking level (e.g. off)
  --preload <p>    off (default: skill only discoverable), skill (SKILL.md loaded before the task),
                   or target (SKILL.md and the scenario's rule); the no-skill arm gets nothing
  --resolve-only   resolve and prove readiness with one tiny OMP generation (evaluate)
  --judge-endpoint <url>  System One judge (default TypeSafe; loopback or approved https hosts only)
  --judge-model <m>       judge model (default jev-latest)
  --write          apply the change instead of only reporting it
  --help           this text
`;

export type CliOptions = {
  command: string;
  selectors: string[];
  root: string;
  out: string | null;
  model: string | null;
  samples: number;
  concurrency: number;
  timeoutSeconds: number;
  baselineRef: string;
  candidateRef: string;
  budget: number;
  write: boolean;
  file: string | null;
  metrics: string;
  scenario: string | null;
  partition: Scenario["partition"];
  thinking: string | null;
  /** Skill text loaded before the task in skill arms. */
  preload: Preload;
  resolveOnly: boolean;
  /** Generate every sample even when an identical run is cached. */
  force: boolean;
  /** Where reusable runs are kept; only real generations are cached. */
  cacheDir: string;
  judgeEndpoint: string | null;
  judgeModel: string | null;
};

const FLAGS: Record<string, keyof CliOptions> = {
  "--root": "root",
  "--out": "out",
  "--model": "model",
  "--samples": "samples",
  "--concurrency": "concurrency",
  "--timeout": "timeoutSeconds",
  "--baseline-ref": "baselineRef",
  "--candidate-ref": "candidateRef",
  "--budget": "budget",
  "--file": "file",
  "--metrics": "metrics",
  "--scenario": "scenario",
  "--partition": "partition",
  "--thinking": "thinking",
  "--preload": "preload",
  "--judge-endpoint": "judgeEndpoint",
  "--judge-model": "judgeModel",
};

const NUMERIC = new Set(["samples", "concurrency", "timeoutSeconds", "budget"]);

export type ParseResult = { ok: true; options: CliOptions } | { ok: false; message: string };

/** Parse argv into options, refusing anything it does not know. */
export function parseArgs(argv: string[]): ParseResult {
  const [command, ...rest] = argv;
  if (!command) return { ok: false, message: "no command given" };
  const options: CliOptions = {
    command,
    selectors: [],
    root: "skills",
    out: null,
    model: null,
    samples: 1,
    concurrency: 1,
    timeoutSeconds: 600,
    baselineRef: "HEAD",
    candidateRef: "worktree",
    budget: 3,
    write: false,
    file: null,
    metrics: ".local/verification-loop/metrics",
    scenario: null,
    partition: "development",
    thinking: null,
    preload: "off",
    resolveOnly: false,
    force: false,
    cacheDir: ".local/verification-loop/cache",
    judgeEndpoint: null,
    judgeModel: null,
  };
  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index]!;
    if (argument === "--write") {
      options.write = true;
      continue;
    }
    if (argument === "--resolve-only") {
      options.resolveOnly = true;
      continue;
    }
    if (argument === "--force") {
      options.force = true;
      continue;
    }
    if (!argument.startsWith("-")) {
      options.selectors.push(argument);
      continue;
    }
    const key = FLAGS[argument];
    if (!key) return { ok: false, message: `unknown option: ${argument}` };
    const value = rest[index + 1];
    if (value === undefined || value.startsWith("-")) {
      return { ok: false, message: `${argument} needs a value` };
    }
    index += 1;
    if (key === "partition") {
      if (value !== "development" && value !== "confirmation")
        return { ok: false, message: "--partition needs development or confirmation" };
      options.partition = value;
      continue;
    }
    if (key === "preload") {
      if (value !== "off" && value !== "skill" && value !== "target")
        return { ok: false, message: "--preload needs off, skill, or target" };
      options.preload = value;
      continue;
    }
    if (NUMERIC.has(key)) {
      const parsed = Number.parseInt(value, 10);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return { ok: false, message: `${argument} needs a positive integer, got ${value}` };
      }
      Object.assign(options, { [key]: parsed });
      continue;
    }
    Object.assign(options, { [key]: value });
  }
  if (options.selectors.length === 0) options.selectors.push("all");
  return { ok: true, options };
}

export type CommandResult = { code: number; output: string };

type TargetReport = {
  target: string;
  verdict: "clean" | "finding" | "unknown";
  findings: Finding[];
  verifierControls?: Record<string, VerifierControlObservation>;
};

const targetKeyOf = (target: Target): string =>
  target.kind === "rule" ? `rule:${target.skill}/${target.path}` : `skill:${target.skill}`;

/** The default output directory: one per command invocation, never overwritten. */
const outputDir = (command: string, out: string | null): string =>
  out ??
  join(
    ".local",
    "verification-loop",
    "runs",
    `${new Date().toISOString().replaceAll(/[:.]/g, "-")}-${command}`,
  );

const absent = (cause: unknown): boolean => (cause as NodeJS.ErrnoException).code === "ENOENT";

/**
 * Rule files of one skill, relative to its directory: `rules/*.md`, plus
 * `<topic>/rules/*.md` for each topic folder that has a `rules/` directory.
 */
async function ruleFilePaths(dir: string): Promise<string[]> {
  const list = async (sub: string): Promise<string[]> =>
    (
      await readdir(join(dir, sub)).catch((cause: unknown) => {
        if (absent(cause)) return [];
        throw cause;
      })
    )
      .filter((entry) => entry.endsWith(".md"))
      .map((entry) => `${sub}/${entry}`);
  const topics = (await readdir(dir, { withFileTypes: true }).catch(() => []))
    .filter((entry) => entry.isDirectory() && entry.name !== "rules")
    .map((entry) => entry.name)
    .sort();
  const nested = await Promise.all(topics.map((topic) => list(`${topic}/rules`)));
  return [...(await list("rules")), ...nested.flat()];
}

async function readSkillFiles(root: string, skill: string): Promise<SkillInput> {
  const dir = join(root, skill);
  const skillText = await readFile(join(dir, "SKILL.md"), "utf8").catch((cause: unknown) => {
    if (absent(cause)) return null;
    throw cause;
  });
  if (skillText === null) return { skillName: skill, skill: "", entryExists: false };
  const ruleFiles: Record<string, string> = {};
  const markdownFiles: Record<string, string> = {};
  // Skill lint reads top-level rules only: topic rules are routed by their own
  // topic entry and carry their own metadata shape.
  for (const path of (await ruleFilePaths(dir)).filter((path) => path.startsWith("rules/"))) {
    ruleFiles[path] = await readFile(join(dir, path), "utf8");
  }
  for (const entry of await readdir(dir)) {
    if (entry.endsWith(".md") && entry !== "SKILL.md")
      markdownFiles[entry] = await readFile(join(dir, entry), "utf8");
  }
  const referenceExists: Record<string, boolean> = {};
  const references = new Set(
    [skillText, ...Object.values(ruleFiles), ...Object.values(markdownFiles)].flatMap(
      ruleReferences,
    ),
  );
  for (const ref of references) {
    if (ref.startsWith("rules/")) continue;
    referenceExists[ref] = await stat(join(root, ref)).then(
      (entry) => entry.isFile(),
      (cause: unknown) => {
        if (absent(cause)) return false;
        throw cause;
      },
    );
  }
  return { skillName: skill, skill: skillText, ruleFiles, markdownFiles, referenceExists };
}

/**
 * Every static check one target can answer without a model.
 *
 * Each instrument keeps its own verdict so the vote gate still applies per
 * instrument; the command merges only the findings.
 */
async function lintTarget(
  root: string,
  target: Target,
  bundle: SkillBundle | null,
  controlObservations?: Record<string, VerifierControlObservation>,
): Promise<TargetReport> {
  const findings: Finding[] = [];
  const files = await readSkillFiles(root, target.skill);
  const ruleFiles = files.ruleFiles ?? {};
  const staticSkill = skillFindings(files).filter(
    (finding) =>
      target.kind === "skill" ||
      finding.location?.startsWith("SKILL.md") ||
      finding.location === target.path ||
      finding.location?.startsWith(`${target.path}:`),
  );
  findings.push(...verdict("skill-lint", staticSkill).findings);

  const scenarios = bundle ? scenariosFor(bundle, target) : [];
  const evalScenarios = bundle && target.kind === "skill" ? bundle.scenarios : scenarios;
  if (bundle) {
    const designScenarios = evalScenarios.map((scenario) => ({
      ...scenario,
      expectations: [...scenario.criteria.must, ...scenario.criteria.mustNot].map(
        (criterion) => normalizeCriterion(criterion).text,
      ),
    }));
    findings.push(
      ...verdict(
        "eval-lint",
        evalFindings({
          scenarios: designScenarios,
          budget: bundle.manifest.defaults.samples * evalScenarios.length,
          testedText: files.skill,
          skillName: target.skill,
          rulePaths: target.kind === "rule" ? [target.path] : Object.keys(ruleFiles),
          existingRulePaths: await ruleFilePaths(join(root, target.skill)),
          ...(await observeScenarioFiles(root, target.skill, designScenarios)),
          ...(controlObservations ? { verifierControls: controlObservations } : {}),
        }),
      ).findings,
    );
  }

  // A skill target owns every scenario in its bundle, so each prompt and each
  // criteria block is linted once whatever the scenario targets.
  for (const scenario of evalScenarios) {
    findings.push(
      ...verdict(
        "criteria-lint",
        lintCriteria(JSON.stringify({ criteria: scenario.criteria }, null, 2), {
          instrumentId: "criteria-lint",
          filepath: `${target.skill}/${scenario.id}`,
        }),
      ).findings,
    );
    findings.push(
      ...verdict(
        "prompt-lint",
        lintPrompt(scenario.task, { filepath: `${target.skill}/${scenario.id}` }),
      ).findings,
    );
  }

  return {
    target: targetKeyOf(target),
    verdict: findings.length > 0 ? "finding" : "clean",
    findings,
    ...(controlObservations
      ? {
          verifierControls: Object.fromEntries(
            evalScenarios
              .filter((scenario) => scenario.verifier && controlObservations[scenario.id])
              .map((scenario) => [scenario.id, controlObservations[scenario.id]]),
          ),
        }
      : {}),
  };
}

async function bundleFor(
  root: string,
  skill: string,
  cache: Map<string, SkillBundle | null>,
): Promise<SkillBundle | null> {
  const cached = cache.get(skill);
  if (cached !== undefined) return cached;
  const bundle = await loadSkillBundle(root, skill).catch(() => null);
  cache.set(skill, bundle);
  return bundle;
}

/** Render one report document and write both files. */
async function writeReport(
  command: string,
  options: CliOptions,
  summary: Record<string, unknown>,
  reports: TargetReport[],
): Promise<string> {
  const controlEvidence = Object.fromEntries(
    reports
      .filter((report) => report.verifierControls && Object.keys(report.verifierControls).length)
      .map((report) => [report.target, report.verifierControls]),
  );
  const targetSummaries = Object.keys(controlEvidence).length
    ? reports.map((report) => {
        if (!report.verifierControls) return report;
        const { verifierControls: _verifierControls, ...summary } = report;
        return summary;
      })
    : reports;
  const dir = outputDir(command, options.out);
  const document = {
    command,
    generatedAt: new Date().toISOString(),
    resultRef: join(dir, `${command}.result.json`),
    summary: {
      ...summary,
      targets: targetSummaries,
      ...(Object.keys(controlEvidence).length ? { verifierControls: controlEvidence } : {}),
    },
    failures: [],
  };
  await writeRunReport("vloop/report", document, {
    dir,
    command,
    target: options.selectors.join(" "),
  });
  return dir;
}

/** The judge this invocation asked for, passed down explicitly; never through process.env. */
function judgeDeps(options: CliOptions): JevDeps {
  return {
    ...(options.judgeEndpoint ? { endpoint: options.judgeEndpoint } : {}),
    ...(options.judgeModel ? { model: options.judgeModel } : {}),
  };
}

function judgeWith(options: CliOptions): { judge: Judge } {
  const deps = judgeDeps(options);
  return { judge: (sample, scenario) => judgeScenarioSample(sample, scenario, deps) };
}

const findingLine = (report: TargetReport): string =>
  `  ${report.verdict === "clean" ? "ok" : "!!"} ${report.target}: ${report.findings.length} finding(s)`;

async function commandLint(options: CliOptions): Promise<CommandResult> {
  const targets = await selectTargets({ selectors: options.selectors, root: options.root });
  const cache = new Map<string, SkillBundle | null>();
  const reports: TargetReport[] = [];
  for (const target of targets) {
    reports.push(
      await lintTarget(options.root, target, await bundleFor(options.root, target.skill, cache)),
    );
  }
  const total = reports.reduce((count, report) => count + report.findings.length, 0);
  const dir = await writeReport(
    "lint",
    options,
    { instruments: ["skill-lint", "eval-lint", "criteria-lint", "prompt-lint"] },
    reports,
  );
  for (const report of reports) {
    await recordRun(options.metrics, {
      tool: "vloop/lint",
      target: report.target,
      verdict: report.verdict,
      findings: report.findings,
      unknown: [],
      jevCalls: 0,
      latencyMs: null,
      inputs: [],
    });
  }
  return {
    code: total > 0 ? 1 : 0,
    output: [
      `vloop lint: ${targets.length} target(s), ${total} finding(s)`,
      ...reports.map(findingLine),
      `report: ${dir}`,
    ].join("\n"),
  };
}

/**
 * Verify is lint plus every contract the repository stores.
 *
 * A bundle that fails its contract is a defect here rather than a silent skip,
 * because a scenario nobody can load is a scenario nobody is running.
 */
async function commandVerify(options: CliOptions): Promise<CommandResult> {
  const targets = await selectTargets({ selectors: options.selectors, root: options.root });
  const reports: TargetReport[] = [];
  const skills = [...new Set(targets.map((target) => target.skill))];
  for (const skill of skills) {
    let bundle: SkillBundle | null = null;
    try {
      bundle = await loadSkillBundle(options.root, skill);
      reports.push({
        target: `skill:${skill}`,
        verdict: "clean",
        findings: [],
      });
    } catch (cause) {
      reports.push({
        target: `skill:${skill}`,
        verdict: "finding",
        findings: [
          {
            checkId: "CONTRACT_INVALID",
            severity: "defect",
            location: `${options.root}/${skill}/evals`,
            detail: (cause as Error).message,
          },
        ],
      });
    }
    const skillTargets = targets.filter((entry) => entry.skill === skill);
    const selectedIds = new Set(
      skillTargets.flatMap((target) =>
        bundle
          ? (target.kind === "skill" ? bundle.scenarios : scenariosFor(bundle, target)).map(
              (scenario) => scenario.id,
            )
          : [],
      ),
    );
    const observedControls = bundle
      ? (
          await observeScenarioFiles(
            options.root,
            skill,
            bundle.scenarios.filter((scenario) => selectedIds.has(scenario.id)),
            { verifierControls: true },
          )
        ).verifierControls
      : undefined;
    for (const target of skillTargets) {
      const lint = await lintTarget(options.root, target, bundle, observedControls);
      if (lint.findings.length > 0) reports.push(lint);
      else if (lint.verifierControls && Object.keys(lint.verifierControls).length) {
        const existing = reports.find((report) => report.target === lint.target);
        if (existing) existing.verifierControls = lint.verifierControls;
        else reports.push(lint);
      }
    }
  }
  const defects = reports
    .flatMap((report) => report.findings)
    .filter((finding) => finding.severity === "defect");
  const dir = await writeReport("verify", options, { skills: skills.length }, reports);
  return {
    code: defects.length > 0 ? 1 : 0,
    output: [
      `vloop verify: ${skills.length} skill(s), ${defects.length} defect(s)`,
      ...reports.filter((report) => report.findings.length > 0).map(findingLine),
      `report: ${dir}`,
    ].join("\n"),
  };
}

const SCENARIO_IMPORT =
  /^import type \{[^}]*\bScenarioData\b[^}]*\} from "[^"]*tools\/verification-loop\/shared\/index\.ts";/m;

const manifestSource = (
  skill: string,
  development: string[],
  confirmation: string[],
  defaults: Record<string, unknown>,
  groups: string[],
): string =>
  `/**
 * Eval manifest for ${skill}.
 *
 * The runner reads this and only what it lists: a scenario file nobody
 * declared is not silently discovered.
 */
import type { EvalManifest } from "../../../tools/verification-loop/shared/index.ts";

const manifest: EvalManifest = ${JSON.stringify(
    { skill, groups, scenarios: { development, confirmation }, defaults },
    null,
    2,
  )};

export default manifest;
`;

/**
 * Rewrite each manifest from the scenario files that exist.
 *
 * This is the one normalization the tool can do without judgement: a file on
 * disk that no manifest lists is invisible to every run, and a listed file
 * that no longer exists breaks the load.
 */
async function commandStandardize(options: CliOptions): Promise<CommandResult> {
  const targets = await selectTargets({ selectors: options.selectors, root: options.root });
  const reports: TargetReport[] = [];
  for (const skill of new Set(targets.map((target) => target.skill))) {
    const dir = join(options.root, skill, "evals");
    // A scenario module imports the shared ScenarioData type. Harness code living
    // beside it (runners, invariants, its own types) is never declared as scenarios,
    // even when a comment mentions the type.
    const files: string[] = [];
    for (const name of (await readdir(dir).catch(() => [])).sort()) {
      if (!name.endsWith(".ts") || name === "manifest.ts") continue;
      if (SCENARIO_IMPORT.test(await readFile(join(dir, name), "utf8"))) files.push(name);
    }
    if (files.length === 0) continue;
    // Manifest alone: a broken scenario module must not erase declared groups or defaults.
    const declared = await loadEvalManifest(options.root, skill).catch(() => null);
    // A file already declared keeps its partition, so a rewrite never moves a
    // held-out confirmation file into development. New files default to
    // development, except the derived set, which is confirmation by convention.
    const heldOut = new Set(declared?.scenarios.confirmation ?? []);
    const isConfirmation = (name: string) =>
      heldOut.has(name) ||
      (name === "derived.ts" && !declared?.scenarios.development.includes(name));
    const development = files.filter((name) => !isConfirmation(name));
    const confirmation = files.filter(isConfirmation);
    const defaults = declared?.defaults ?? {
      models: [DEFAULT_MODEL],
      samples: 4,
      timeoutSeconds: 600,
    };
    const groups = declared?.groups ?? [];
    const path = join(dir, "manifest.ts");
    // Compare content, not text: a formatter rewriting quotes is not drift.
    const same =
      declared &&
      JSON.stringify([declared.skill, declared.groups, declared.scenarios, declared.defaults]) ===
        JSON.stringify([skill, groups, { development, confirmation }, defaults]);
    if (same) continue;
    const next = manifestSource(skill, development, confirmation, defaults, groups);
    const findings: Finding[] = [
      {
        checkId: "MANIFEST_DRIFT",
        severity: "flaw",
        location: path,
        detail: `manifest does not match the ${files.length} scenario file(s) on disk`,
      },
    ];
    if (options.write) await writeFile(path, next);
    reports.push({ target: `skill:${skill}`, verdict: "finding", findings });
  }
  const dir = await writeReport("standardize", options, { write: options.write }, reports);
  return {
    code: reports.length > 0 && !options.write ? 1 : 0,
    output: [
      `vloop standardize: ${reports.length} manifest(s) ${options.write ? "rewritten" : "out of date"}`,
      ...reports.map(findingLine),
      `report: ${dir}`,
    ].join("\n"),
  };
}

/** Collect the scenarios each selected target actually has. */
async function scenariosForTargets(root: string, targets: Target[]): Promise<Scenario[]> {
  const cache = new Map<string, SkillBundle | null>();
  const scenarios: Scenario[] = [];
  for (const target of targets) {
    const bundle = await bundleFor(root, target.skill, cache);
    if (!bundle) continue;
    scenarios.push(...scenariosFor(bundle, target));
  }
  return scenarios;
}

/**
 * A skill selection runs the whole bundle: the skill target plus one rule
 * target per distinct rule its scenarios name, so rule-scoped scenarios keep
 * their own target key instead of disappearing from `evaluate all`.
 */
async function withRuleTargets(root: string, targets: Target[]): Promise<Target[]> {
  const cache = new Map<string, SkillBundle | null>();
  const out: Target[] = [];
  const seen = new Set<string>();
  const add = (target: Target): void => {
    const key = targetKeyOf(target);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(target);
  };
  for (const target of targets) {
    add(target);
    if (target.kind !== "skill") continue;
    const bundle = await bundleFor(root, target.skill, cache);
    for (const scenario of bundle?.scenarios ?? []) {
      if (scenario.target.kind === "rule")
        add({ kind: "rule", skill: target.skill, path: scenario.target.path });
    }
  }
  return out;
}

async function commandEvaluate(
  options: CliOptions,
  deps: EvaluateDeps = {},
): Promise<CommandResult> {
  if (options.resolveOnly) {
    const model = await resolveOmpModel(options.model ?? DEFAULT_MODEL);
    const preflight = await preflightOmpModel(model, deps.preflight);
    return {
      code: 0,
      output: `model: ${model}\npartition: ${options.partition}\npreflight: ${preflight.status}, host ${preflight.host}, readyMs: ${preflight.readyMs ?? "unknown"}, checked at ${preflight.checkedAt}`,
    };
  }
  const targets = await withRuleTargets(
    options.root,
    await selectTargets({ selectors: options.selectors, root: options.root }),
  );
  let scenarios = (await scenariosForTargets(options.root, targets)).filter(
    (scenario) => scenario.partition === options.partition,
  );
  if (options.scenario)
    scenarios = scenarios.filter((scenario) => scenario.id === options.scenario);
  if (scenarios.length === 0) {
    const message = options.scenario
      ? `no scenario named ${options.scenario}`
      : "no scenario matched the selectors";
    return { code: 2, output: message };
  }
  const dir = outputDir("evaluate", options.out);
  const run = await evaluateTargets(
    {
      targets,
      scenarios,
      partition: options.partition,
      root: options.root,
      model: options.model ?? undefined,
      samples: options.samples,
      concurrency: options.concurrency,
      // An injected runner is not a real generation and must not fill the real cache.
      cacheDir: deps.runner ? undefined : options.cacheDir,
      force: options.force,
      timeoutSeconds: options.timeoutSeconds,
      thinking: options.thinking ?? undefined,
      preload: options.preload,
      artifactsDir: join(dir, "transcripts"),
      judge: judgeIdentity(judgeDeps(options)),
    },
    { ...judgeWith(options), ...deps },
  );
  await writeRunReport("vloop/run", run, { dir, command: "evaluate" });
  const eligible = run.samples.filter((sample) => !sample.infrastructure);
  const concluded = eligible.filter((sample) => sample.status === "concluded").length;
  return {
    code: run.failures.length > 0 ? 1 : 0,
    output: `vloop evaluate: ${concluded}/${eligible.length} concluded, ${run.failures.length} unexpected failure(s)\npartition: ${options.partition}\n${cacheLine(run, options)}\ninfrastructure interruptions: single ${run.samples.length - eligible.length} (excluded)\nsuspected stalls (counted as truncated): ${run.samples.filter((sample) => sample.suspectedStall && !sample.infrastructure).length}\nreport: ${dir}`,
  };
}

/** Say plainly how many samples were reused, so a cached result is never mistaken for a fresh one. */
function cacheLine(run: Run, options: CliOptions): string {
  const marks = run.samples.map((sample) => sample.cache);
  if (marks.every((mark) => mark === undefined)) return "cache: off";
  const reused = marks.filter((mark) => mark?.hit).length;
  return `cache: ${reused} reused, ${run.samples.length - reused} generated${options.force ? " (--force)" : ""} [${options.cacheDir}]`;
}

/**
 * Judge the concluded answers of a stored run.
 *
 * Judging reads the transcript the run kept. A sample without one cannot be
 * scored, and saying so is the honest answer.
 */
async function commandJudge(options: CliOptions): Promise<CommandResult> {
  const path = options.file ?? options.selectors.find((selector) => selector.endsWith(".json"));
  if (!path) return { code: 2, output: "judge needs --file <run.json>" };
  const run = await readValidatedJson("vloop/run", path);
  const scenarios = await scenariosForTargets(
    options.root,
    await withRuleTargets(
      options.root,
      await selectTargets({
        selectors: options.selectors.filter((s) => !s.endsWith(".json")),
        root: options.root,
      }),
    ),
  );
  const byId = new Map(scenarios.map((scenario) => [scenario.id, scenario]));
  const judged: Run = {
    ...run,
    samples: [...run.samples],
    judge: judgeIdentity(judgeDeps(options)),
  };
  let scored = 0;
  const unjudgeable: string[] = [];
  const unmatched: string[] = [];
  for (const [index, sample] of judged.samples.entries()) {
    const scenario = byId.get(sample.scenario);
    const transcript = sample.transcriptPath;
    if (sample.infrastructure || sample.status !== "concluded") continue;
    if (!scenario) {
      unmatched.push(sample.id);
      continue;
    }
    if (!transcript) {
      unjudgeable.push(sample.id);
      continue;
    }
    const finalText = await readFile(transcript, "utf8").catch(() => "");
    if (!finalText) {
      unjudgeable.push(sample.id);
      continue;
    }
    const result = await judgeScenarioSample(
      { status: "concluded", finalText },
      { criteria: scenario.criteria },
      judgeDeps(options),
    );
    judged.samples[index] = {
      ...sample,
      quality: {
        decided: result.decided,
        met: result.met,
        unknown: result.unknown,
        score: result.qualityScore,
      },
    };
    scored += 1;
  }
  const dir = outputDir("judge", options.out);
  await writeRunReport("vloop/run", judged, { dir, command: "judge" });
  return {
    code: unjudgeable.length > 0 || unmatched.length > 0 ? 1 : 0,
    output: `vloop judge: ${scored} sample(s) scored, ${unjudgeable.length} without a transcript, ${unmatched.length} without a loaded scenario (pass the run's selector)\nreport: ${dir}`,
  };
}

async function commandCompare(
  options: CliOptions,
  deps: EvaluateDeps = {},
): Promise<CommandResult> {
  const targets = await withRuleTargets(
    options.root,
    await selectTargets({ selectors: options.selectors, root: options.root }),
  );
  let scenarios = (await scenariosForTargets(options.root, targets)).filter(
    (scenario) => scenario.partition === options.partition,
  );
  if (options.scenario)
    scenarios = scenarios.filter((scenario) => scenario.id === options.scenario);
  if (scenarios.length === 0) {
    const message = options.scenario
      ? `no scenario named ${options.scenario}`
      : "no scenario matched the selectors";
    return { code: 2, output: message };
  }
  const dir = outputDir("compare", options.out);
  const run = await runPairedBaseline(
    {
      targets,
      scenarios,
      partition: options.partition,
      root: options.root,
      model: options.model ?? undefined,
      samples: options.samples,
      concurrency: options.concurrency,
      cacheDir: deps.runner ? undefined : options.cacheDir,
      force: options.force,
      timeoutSeconds: options.timeoutSeconds,
      thinking: options.thinking ?? undefined,
      preload: options.preload,
      baselineRef: options.baselineRef,
      candidateRef: options.candidateRef,
      artifactsDir: join(dir, "transcripts"),
      judge: judgeIdentity(judgeDeps(options)),
    },
    { ...judgeWith(options), ...deps },
  );
  await writeValidatedJson("vloop/run", join(dir, "compare.run.json"), run);
  const comparison = compareRun(run);
  await writeRunReport("vloop/comparison", comparison, { dir, command: "compare" });
  const completion = comparison.completionDelta.delta;
  const quality = comparison.qualityDelta.delta;
  const caveat = comparison.decisive
    ? ""
    : `\nquality is NOT decisive: judge ${run.judge.model} has not passed pair validation`;
  return {
    code: run.failures.length > 0 ? 1 : 0,
    output: `vloop compare: completion ${completion ?? "n/a"}, quality ${quality ?? "n/a"} (${comparison.scope})${caveat}\npartition: ${options.partition}\n${cacheLine(run, options)}\ninfrastructure interruptions: baseline ${comparison.infrastructure?.baseline ?? 0}, candidate ${comparison.infrastructure?.candidate ?? 0} (excluded)\nsuspected stalls (counted as truncated): ${comparison.suspectedStalls?.length ?? 0}\nreport: ${dir}`,
  };
}

/**
 * Propose revisions and keep only one that measured better.
 *
 * Candidates are generated by the model, then measured against the working
 * tree with the same paired machinery as `compare`. Nothing is written back
 * without `--write`, and nothing is retained without a positive delta.
 */
async function commandOptimize(options: CliOptions): Promise<CommandResult> {
  const targets = await selectTargets({ selectors: options.selectors, root: options.root });
  const target = targets[0];
  if (!target) return { code: 2, output: "optimize needs exactly one target" };
  let scenarios = (await scenariosForTargets(options.root, [target])).filter(
    (scenario) => scenario.partition === options.partition,
  );
  if (options.scenario)
    scenarios = scenarios.filter((scenario) => scenario.id === options.scenario);
  if (scenarios.length === 0) return { code: 2, output: "no scenario for that target" };
  // A judge model is an instrument: optimize retains a revision on quality alone,
  // so it refuses before spending when that judge's quality is not decisive.
  const judge = judgeIdentity(judgeDeps(options));
  if (!judgeIsDecisive(judge.model)) {
    return {
      code: 2,
      output: `JUDGE_NOT_VALIDATED: judge ${judge.model} has not passed pair validation for result-judging/criteria; its scores cannot decide a revision`,
    };
  }

  const dir = outputDir("optimize", options.out);
  const filePath =
    target.kind === "rule"
      ? join(options.root, target.skill, target.path)
      : join(options.root, target.skill, "SKILL.md");
  const original = await readFile(filePath, "utf8");

  const candidates: { id: string; path: string; comparisonRef: string; delta: number | null }[] =
    [];
  let retained: { id: string; reason: string } | null = null;
  let best = 0;

  for (let index = 0; index < options.budget; index += 1) {
    const candidateDir = await scratchDir(`vloop-candidate-${index}`);
    await cp(join(options.root, target.skill), join(candidateDir, target.skill), {
      recursive: true,
      force: true,
    });
    const revision = await reviseText(original, scenarios, options, index);
    await writeFile(
      join(candidateDir, target.skill, target.kind === "rule" ? target.path : "SKILL.md"),
      revision,
    );
    const arm = await materializeArm("candidate", "worktree", [target], { root: candidateDir });
    const run = await runPairedBaseline(
      {
        targets: [target],
        scenarios,
        partition: options.partition,
        root: options.root,
        model: options.model ?? undefined,
        samples: options.samples,
        timeoutSeconds: options.timeoutSeconds,
        preload: options.preload,
        baselineRef: "worktree",
        candidateRef: "worktree",
        artifactsDir: join(dir, `candidate-${index}`, "transcripts"),
        judge: judgeIdentity(judgeDeps(options)),
        preparedArm: arm,
      },
      judgeWith(options),
    );
    const comparison = compareRun(run);
    const comparisonPath = join(dir, `candidate-${index}.comparison.json`);
    await writeValidatedJson("vloop/comparison", comparisonPath, comparison);
    const delta = comparison.qualityDelta.delta;
    const candidatePath = join(dir, `candidate-${index}.md`);
    await writeFile(candidatePath, revision);
    candidates.push({
      id: `candidate-${index}`,
      path: candidatePath,
      comparisonRef: comparisonPath,
      delta,
    });
    if (delta !== null && delta > best) {
      best = delta;
      retained = {
        id: `candidate-${index}`,
        reason: `quality delta ${delta.toFixed(3)} over the working tree`,
      };
      if (options.write) await writeFile(filePath, revision);
    }
  }

  const optimization = validated("vloop/optimization", {
    ranAt: new Date().toISOString(),
    target: targetKeyOf(target),
    partition: options.partition,
    budget: options.budget,
    candidates: candidates.map(({ id, path, comparisonRef }) => ({ id, path, comparisonRef })),
    retained,
    failures: [],
  });
  await writeRunReport("vloop/optimization", optimization, { dir, command: "optimize" });
  return {
    code: retained ? 0 : 1,
    output: `vloop optimize: ${candidates.length} candidate(s), ${retained ? `retained ${retained.id}` : "nothing retained"}${options.write && retained ? ", written" : ""}\npartition: ${options.partition}\nreport: ${dir}`,
  };
}

/** Ask the model for one revision of the target text, grounded in its scenarios. */
async function reviseText(
  original: string,
  scenarios: Scenario[],
  options: CliOptions,
  index: number,
): Promise<string> {
  const criteria = scenarios
    .slice(0, 5)
    .map(
      (scenario) =>
        `- ${scenario.task}\n  must: ${scenario.criteria.must.map((criterion) => normalizeCriterion(criterion).text).join("; ")}`,
    )
    .join("\n");
  const prompt = [
    "Revise the following instruction file so an agent reading it handles these cases better.",
    "Keep it the same kind of document. Return the complete revised file and nothing else.",
    `Revision attempt ${index + 1}.`,
    "",
    "## Cases",
    criteria,
    "",
    "## File",
    original,
  ].join("\n");
  const model = await resolveOmpModel(options.model ?? DEFAULT_MODEL);
  const result = await ompRun({
    prompt,
    model,
    cwd: process.cwd(),
    maxTimeSec: options.timeoutSeconds,
  });
  return result.conclusion.finalText || original;
}

/** Coverage of one paired no-skill vs with-skill run, read from its `compare.run.json`. */
async function commandCoverage(options: CliOptions, file: string): Promise<CommandResult> {
  const run = await readValidatedJson("vloop/run", file);
  const skills = [
    ...new Set(
      run.samples.map((sample) => sample.target.replace(/^(skill|rule):/, "").split("/")[0]!),
    ),
  ];
  const cache = new Map<string, SkillBundle | null>();
  const scenarios: Scenario[] = [];
  const rules: Record<string, string[]> = {};
  for (const skill of skills) {
    const bundle = await bundleFor(options.root, skill, cache);
    if (!bundle) continue;
    scenarios.push(...bundle.scenarios.filter((scenario) => scenario.partition === run.partition));
    rules[skill] = await ruleFilePaths(join(options.root, skill));
  }
  const coverage = coverageOf(run.samples, scenarios, rules);
  const dir = outputDir("report", options.out);
  await mkdir(dir, { recursive: true });
  await writeValidatedJson("vloop/report", join(dir, "report.result.json"), {
    command: "report",
    generatedAt: new Date().toISOString(),
    resultRef: file,
    summary: { coverage: coverage.skills },
    failures: [],
  });
  const lines = Object.entries(coverage.skills).flatMap(([skill, entry]) => [
    `${skill}: ${LABELS.map((label) => `${label} ${entry.counts[label]}`).join(", ")}`,
    ...Object.entries(entry.scenarios).map(
      ([id, item]) =>
        `  ${item.label} ${id}: without ${item.baseline.passed}/${item.baseline.of}, with ${item.candidate.passed}/${item.candidate.of}` +
        (item.undecided.length > 0 ? ` (undecided: ${item.undecided.join(", ")})` : ""),
    ),
    `  no discriminating scenario: ${entry.uncovered.join(", ") || "none"}`,
  ]);
  await writeFile(join(dir, "report.report.md"), `# Coverage\n\n${lines.join("\n")}\n`);
  return {
    code: 0,
    output: `vloop report: coverage of ${file}\n${lines.join("\n")}\nreport: ${dir}`,
  };
}

async function commandReport(options: CliOptions): Promise<CommandResult> {
  if (options.file) return commandCoverage(options, options.file);
  const { records, corrupt } = await loadMetrics(options.metrics);
  const aggregate = aggregateMetrics(records);
  const dir = outputDir("report", options.out);
  await mkdir(dir, { recursive: true });
  const document = {
    command: "report",
    generatedAt: new Date().toISOString(),
    resultRef: options.metrics,
    summary: { ...aggregate.totals, corrupt: corrupt.length },
    failures: [],
  };
  await writeValidatedJson("vloop/report", join(dir, "report.result.json"), document);
  const skipped =
    corrupt.length > 0
      ? `\n  ${corrupt.length} corrupt metric file(s) skipped: ${corrupt.join(", ")}`
      : "";
  await writeFile(
    join(dir, "report.report.md"),
    renderMetricsReport(aggregate) + (skipped ? `\n\n${skipped.trim()}` : ""),
  );
  return {
    code: 0,
    output: `vloop report: ${aggregate.totals.records} record(s) over ${aggregate.totals.targets} target(s)${skipped}\nreport: ${dir}`,
  };
}

const COMMANDS: Record<
  string,
  (options: CliOptions, deps: EvaluateDeps) => Promise<CommandResult>
> = {
  lint: commandLint,
  verify: commandVerify,
  standardize: commandStandardize,
  evaluate: commandEvaluate,
  judge: commandJudge,
  compare: commandCompare,
  optimize: commandOptimize,
  report: commandReport,
};

/** Run one command. Exit 0 clean, 1 findings, 2 the caller asked for something impossible. */
export async function runCli(
  argv: string[] = process.argv.slice(2),
  deps: EvaluateDeps = {},
): Promise<CommandResult> {
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    return { code: argv.length === 0 ? 2 : 0, output: USAGE };
  }
  const parsed = parseArgs(argv);
  if (!parsed.ok) return { code: 2, output: `${parsed.message}\n\n${USAGE}` };
  const command = COMMANDS[parsed.options.command];
  if (!command)
    return { code: 2, output: `unknown command: ${parsed.options.command}\n\n${USAGE}` };
  try {
    return await command(parsed.options, deps);
  } catch (cause) {
    const error = cause as Error & { code?: string; kind?: string };
    return { code: 2, output: `${parsed.options.command} failed: ${error.message}` };
  }
}

const invokedDirectly = Boolean(process.argv[1]) && basename(process.argv[1]!) === "vloop.ts";

if (invokedDirectly) {
  const { code, output } = await runCli();
  console.log(output);
  process.exit(code);
}
