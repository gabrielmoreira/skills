/**
 * Phase 6 - paired baseline evaluation and comparison.
 *
 * Spec: 06-loop/PSEUDO.md. This is the only layer that executes agents and the
 * only one that may support an effectiveness claim.
 *
 * Invariants:
 * 1. No delta, no claim.
 * 2. Completion and quality stay strictly separate.
 * 3. No concluded answer, no quality denominator.
 * 4. Jev judges; OMP models generate.
 * 5. Both arms differ in exactly one thing: the files the skill was read from.
 */
import { spawn } from "node:child_process";
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { Attempt as AttemptSchema } from "../shared/contracts.ts";
import {
  buildOmpProfile,
  materializeGitRef,
  ompRun,
  ompVersion,
  preflightOmpModel,
  validated,
  removeDir,
  removeOmpProfile,
  resolveOmpModel,
  DEFAULT_MODEL,
  scratchDir,
  selectTargets,
  sha256,
  withRetry,
  judgeIdentity,
  judgeIsDecisive,
  type JudgeIdentity,
  type Attempt,
  type RetryResult,
  type Comparison,
  type Conclusion,
  type Failure,
  type Profile,
  type ModelPreflight,
  type PreflightDeps,
  type Run,
  type RunOptions,
  type Sample,
  type SampleQuality,
  type Scenario,
  type Target,
} from "../shared/index.ts";
import { judgeScenarioSample } from "../05-result-judging/result-judging.ts";

export type ArmName = "single" | "baseline" | "candidate";

/**
 * Where an arm reads the skill from.
 *
 * `worktree` is the files as they are right now, uncommitted work included:
 * comparison never checks out and never stashes, because the working tree is
 * the candidate and destroying it would destroy the measurement. `none` gives
 * the arm no skill at all, which is the with/without screen. Anything else is
 * a git ref, read through `git show` without touching the tree.
 */
export type ArmRef = "worktree" | "none" | (string & {});

export type Arm = {
  name: ArmName;
  ref: ArmRef;
  /** The directory OMP loads skills from, or null for the control arm. */
  dir: string | null;
  /** Content hash per skill file, so a claim names the bytes it was measured on. */
  hashes: Record<string, string>;
};

/**
 * What one execution returns.
 *
 * The stream comes back beside the conclusion because judging, replay, and
 * any later dispute need the transcript, and a hash of text nobody kept is
 * not evidence of anything.
 */
export type RunOutcome = {
  conclusion: Conclusion;
  stream?: string;
  timedOut?: boolean;
  lastProgressAt?: string | null;
};

export type Runner = (request: RunRequest) => Promise<RunOutcome>;

export type RunRequest = {
  prompt: string;
  model: string;
  cwd: string;
  arm: ArmName;
  profile: string | null;
  maxTimeSec: number;
  thinking: string;
  /** Skill text loaded before the task; absent when the agent must find the skill itself. */
  systemPrompt?: string;
};

/**
 * What a skill arm starts with.
 *
 * `off` only makes the skill discoverable, which measures activation and
 * content together: a sample that never opened the skill says nothing about
 * its text. `skill` loads the arm's SKILL.md before the task; `target` also
 * loads the rule file the scenario targets. The control arm is never handed
 * text in any mode.
 */
export type Preload = "off" | "skill" | "target";

export type Judge = typeof judgeScenarioSample;

export type EvaluateDeps = {
  runner?: Runner;
  judge?: Judge;
  now?: () => Date;
  preflight?: PreflightDeps;
  spawnImpl?: RunOptions["spawnImpl"];
  /** Injected so tests do not pay the real backoff. */
  sleep?: (ms: number) => Promise<void>;
  /** Injected for tests; the real one shells out to git. */
  materialize?: typeof materializeGitRef;
};

export type EvaluateOptions = {
  selectors?: string[];
  targets?: Target[];
  scenarios?: Scenario[];
  partition?: Scenario["partition"];
  model?: string;
  samples?: number;
  timeoutSeconds?: number;
  thinking?: string;
  arm?: ArmName;
  armRef?: ArmRef;
  /** A prepared arm; when absent one is materialized from `armRef`. */
  preparedArm?: Arm;
  command?: Run["command"];
  root?: string;
  cwd?: string;
  /** Workspace seed root; each sample still gets its own directory under it. */
  workspaceRoot?: string;
  /** Where transcripts are kept; without it a run leaves only hashes. */
  artifactsDir?: string;
  /** The judge this run is scored by; recorded so no number is attributed to another judge. */
  judge?: JudgeIdentity;
  /**
   * Samples run at once within one arm. Scheduling interleaves tasks so two
   * samples of the same task never overlap and could not copy each other.
   */
  concurrency?: number;
  /** Directory of reusable runs; absent means every sample is generated. */
  cacheDir?: string;
  /** Generate even when an identical run is cached; the new result replaces it. */
  force?: boolean;
  /** Skill text loaded before the task in skill arms; `off` by default. */
  preload?: Preload;
};

const SEED: Record<string, string> = {
  "package.json": '{\n  "name": "workspace",\n  "type": "module"\n}\n',
  "src/index.js": "export function main() {\n  return null;\n}\n",
};

const targetKeyOf = (target: Target): string =>
  target.kind === "rule" ? `rule:${target.skill}/${target.path}` : `skill:${target.skill}`;

const exists = async (path: string): Promise<boolean> =>
  await stat(path).then(
    () => true,
    () => false,
  );

/** Hash every file under a directory, keyed by its path relative to that directory. */
async function hashTree(dir: string, prefix = ""): Promise<Record<string, string>> {
  const hashes: Record<string, string> = {};
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      Object.assign(hashes, await hashTree(join(dir, entry.name), relative));
      continue;
    }
    hashes[relative] = sha256(await readFile(join(dir, entry.name), "utf8"));
  }
  return hashes;
}

/**
 * Put one arm's copy of every selected skill on disk.
 *
 * Both arms read from a scratch copy even when the ref is the working tree, so
 * the only asymmetry left between them is the content of the files.
 */
export async function materializeArm(
  name: ArmName,
  ref: ArmRef,
  targets: Target[],
  options: { root?: string; deps?: EvaluateDeps } = {},
): Promise<Arm> {
  if (ref === "none") return { name, ref, dir: null, hashes: {} };
  const root = options.root ?? "skills";
  const materialize = options.deps?.materialize ?? materializeGitRef;
  const dir = await scratchDir(`vloop-${name}`);
  const skills = [...new Set(targets.map((target) => target.skill))];
  for (const skill of skills) {
    const destination = join(dir, skill);
    await mkdir(destination, { recursive: true });
    if (ref === "worktree") {
      await cp(join(root, skill), destination, { recursive: true, force: true });
      continue;
    }
    await materialize(ref, `${root}/${skill}`, destination);
  }
  return { name, ref, dir, hashes: await hashTree(dir) };
}

export type PlanItem = {
  target: Target;
  targetKey: string;
  scenario: Scenario;
  sampleIndex: number;
};

/**
 * The execution plan both arms share.
 *
 * Building it once is what makes the arms paired: the same targets, the same
 * scenarios, the same sample count, in the same order. An arm that built its
 * own plan could differ in a way no assertion would catch.
 */
export function buildPlan(targets: Target[], scenarios: Scenario[], samples: number): PlanItem[] {
  const plan: PlanItem[] = [];
  for (const target of targets) {
    const applicable = scenarios.filter((scenario) => {
      if (scenario.target.skill && scenario.target.skill !== target.skill) return false;
      if (scenario.target.kind !== target.kind) return false;
      if (scenario.target.kind !== "rule") return true;
      return target.kind === "rule" && scenario.target.path === target.path;
    });
    for (const scenario of applicable) {
      for (let sampleIndex = 0; sampleIndex < samples; sampleIndex += 1) {
        plan.push({ target, targetKey: targetKeyOf(target), scenario, sampleIndex });
      }
    }
  }
  return plan;
}

/**
 * One throwaway workspace per sample.
 *
 * Sharing one directory across calls was the worst determinism defect in the
 * first version: with six running at once, one call read the file another had
 * just written, and a sample was no longer independent of its neighbours.
 */
export async function prepareWorkspace(
  scenario: Scenario,
  options: { root?: string; skill: string; base: string; id: string },
): Promise<string> {
  const dir = join(options.base, `w-${options.id}`);
  for (const [relative, content] of Object.entries(SEED)) {
    const target = join(dir, relative);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  // An explicit `fixture` must exist. Without one, `fixtures/<scenario id>` is
  // used when present: the convention every skill's fixtures were written to.
  const fixtures = join(options.root ?? "skills", options.skill, "evals", "fixtures");
  const fixtureId = scenario.fixture ?? scenario.id;
  const fixture = join(fixtures, fixtureId);
  if (!(await exists(fixture))) {
    if (!scenario.fixture) return dir;
    const error = new Error(`fixture not found: ${fixture}`) as Error & { kind?: string };
    error.kind = "configuration";
    throw error;
  }
  await cp(fixture, dir, { recursive: true, force: true });
  // A scenario may need history rather than files: a review needs a range, and
  // a range needs commits. A fixture that ships setup.sh builds one, once, in
  // the throwaway workspace before the agent sees it.
  const setup = join(dir, "setup.sh");
  if (await exists(setup)) {
    await runSetup(dir, fixtureId);
    await rm(setup, { force: true });
  }
  return dir;
}

/** Run a fixture's setup script, failing loudly: a half-built fixture measures nothing. */
async function runSetup(dir: string, fixtureId: string): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<{ code: number; err: string }>();
  let err = "";
  const child = spawn("bash", ["setup.sh"], { cwd: dir, stdio: ["ignore", "ignore", "pipe"] });
  child.stderr?.on("data", (chunk) => (err += chunk));
  child.on("error", (error) => resolve({ code: -1, err: err + error.message }));
  child.on("close", (code) => resolve({ code: code ?? -1, err }));
  const outcome = await promise;
  if (outcome.code === 0) return;
  const error = new Error(
    `fixture setup failed (exit ${outcome.code}) for ${fixtureId}\n${outcome.err.trim().split("\n").slice(-5).join("\n")}`,
  ) as Error & { kind?: string };
  error.kind = "configuration";
  throw error;
}

const EMPTY_QUALITY: SampleQuality = { decided: 0, met: 0, unknown: [], score: null };

/**
 * Shape any thrown error as an unexpected failure.
 *
 * A failure here is never a criterion outcome: a dead model, a dropped
 * connection, a session that ended early, and a broken fixture are reported
 * as what they are rather than folded into a low score.
 */
function failureOf(stage: string, cause: unknown): Failure {
  const error = cause as Error & { kind?: Failure["kind"] };
  return {
    stage,
    kind: error?.kind ?? "unknown",
    retryable: false,
    attempt: 1,
    message: error?.message ?? String(cause),
  };
}

/**
 * The skill text a sample starts with, read from the arm's own copy so each
 * arm is handed exactly the bytes it is measured on. Files are passed whole.
 */
async function preloadText(
  arm: Arm,
  target: Target,
  preload: Preload,
): Promise<string | undefined> {
  if (preload === "off" || !arm.dir) return undefined;
  const files = ["SKILL.md"];
  if (preload === "target" && target.kind === "rule") files.push(target.path);
  const parts = [
    `The skill \`${target.skill}\` is loaded for this task. Its other files are readable at skill://${target.skill}/<path>.`,
  ];
  for (const file of files) {
    const text = await readFile(join(arm.dir, target.skill, file), "utf8");
    parts.push(`<skill name="${target.skill}" path="${file}">\n${text.trimEnd()}\n</skill>`);
  }
  return parts.join("\n\n");
}

type SampleContext = {
  model: string;
  profile: Profile | null;
  timeoutSeconds: number;
  thinking: string;
  preload: Preload;
  root: string;
  workspaceRoot: string;
  /** Where transcripts land, or null when nobody asked for them. */
  artifactsDir: string | null;
  runner: Runner;
  judge: Judge;
  sleep?: (ms: number) => Promise<void>;
  now: () => Date;
  /** Reuse of identical earlier runs, or null when no cache was asked for. */
  cache: RunCache | null;
};

type RunCache = { dir: string; force: boolean; harness: string; concurrency: number };

/** A stored generation; parsed on read so a corrupt or foreign file is a miss, never reused. */
const CachedRun = z.object({
  outcome: z.looseObject({
    stream: z.string().optional(),
    conclusion: z.looseObject({
      status: z.literal("concluded"),
      stopReason: z.string().nullable(),
      finalText: z.string(),
    }),
    timedOut: z.boolean().optional(),
    lastProgressAt: z.string().nullable().optional(),
  }),
  attempts: z.array(AttemptSchema),
  durationMs: z.number().nonnegative(),
});
type CachedRun = { outcome: RunOutcome; attempts: Attempt[]; durationMs: number };

/**
 * The harness a run executed under: every non-test vloop source file (the
 * directory holds only `.ts` code and `.md` docs), the Bun runtime that ran it,
 * and the agent runner (the OMP build, or an injected runner).
 *
 * Recorded on every run so a chunk can be tied to its conditions, and hashed
 * into the cache key. A hand-bumped version gets forgotten; a hash of the code
 * does not. Any edit, even a comment, invalidates the cache, which costs a
 * rerun and never a wrong reuse.
 */
let sourceHashMemo: Promise<string> | null = null;
function sourceHash(): Promise<string> {
  sourceHashMemo ??= (async () => {
    const base = join(dirname(fileURLToPath(import.meta.url)), "..");
    const files = (await readdir(base, { recursive: true }))
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
      .sort();
    const parts = await Promise.all(
      files.map(async (file) => `${file}\0${sha256(await readFile(join(base, file), "utf8"))}`),
    );
    return sha256(parts.join("\n"));
  })();
  return sourceHashMemo;
}

type HarnessIdentity = { source: string; runtime: string; agent: string };

async function harnessIdentity(runner: "omp" | "injected"): Promise<HarnessIdentity> {
  return {
    source: await sourceHash(),
    runtime: `bun/${process.versions.bun ?? "unknown"}`,
    agent: runner === "omp" ? await ompVersion() : "injected-runner",
  };
}

/** Hash every file the agent starts with, so a changed fixture is a different input. */
async function workspaceHash(dir: string): Promise<string> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
  const parts = await Promise.all(
    files.map(async (file) => `${file.slice(dir.length)}\0${sha256(await readFile(file, "utf8"))}`),
  );
  return sha256(parts.join("\n"));
}

/**
 * Keep the transcript beside the record.
 *
 * A sample whose text was thrown away cannot be judged again, replayed, or
 * disputed, and the hash alone proves nothing to a later reader.
 */
async function storeTranscript(
  dir: string,
  id: string,
  stream: string | undefined,
  finalText: string,
): Promise<string | null> {
  const safe = `${id.replaceAll(/[^a-z0-9._-]+/gi, "-")}-${sha256(JSON.stringify([id, stream, finalText]))}`;
  await mkdir(dir, { recursive: true });
  const path = join(dir, `${safe}.final.txt`);
  await writeFile(path, finalText);
  if (stream) await writeFile(join(dir, `${safe}.stream.jsonl`), stream);
  return path;
}

/** The connection-drop text OMP reported in a live run (2026-10-01). */
const SOCKET_CLOSED = /socket connection was closed unexpectedly/i;

function infrastructureReason(failures: Failure[]): string | undefined {
  return failures.some((failure) => failure.kind === "transport")
    ? "transport failure during generation"
    : undefined;
}

function suspectedStall(outcome: RunOutcome, startedAt: string, endedAt: string): boolean {
  if (outcome.conclusion.status !== "truncated" || outcome.lastProgressAt === undefined)
    return false;
  if (
    !outcome.timedOut &&
    !["aborted", "abort", "harness_timeout", "timeout"].includes(
      outcome.conclusion.stopReason ?? "",
    )
  )
    return false;
  const start = Date.parse(startedAt);
  const end = Date.parse(endedAt);
  const progress = outcome.lastProgressAt === null ? start : Date.parse(outcome.lastProgressAt);
  return end > start && progress >= start && progress <= end && end - progress >= (end - start) / 2;
}
/** Execute one planned sample under one arm and shape it as a `Sample` record. */
async function runOneSample(
  item: PlanItem,
  arm: Arm,
  context: SampleContext,
): Promise<{ sample: Sample; failures: Failure[] }> {
  const id = `${arm.name[0]}-${item.targetKey}-${item.scenario.id}-${item.sampleIndex}`;
  const failures: Failure[] = [];
  let startedAt = context.now().toISOString();
  let cwd: string;
  let systemPrompt: string | undefined;
  // A skill file that cannot be read is a setup failure like a broken fixture.
  let stage = "workspace";
  try {
    cwd = await prepareWorkspace(item.scenario, {
      root: context.root,
      skill: item.target.skill,
      base: context.workspaceRoot,
      id: sha256(id).slice(0, 8),
    });
    stage = "preload";
    systemPrompt = await preloadText(arm, item.target, context.preload);
  } catch (cause) {
    const failure = failureOf(stage, cause);
    failures.push(failure);
    const sample = errorSample(id, item, arm, [failure]);
    sample.startedAt = startedAt;
    sample.endedAt = context.now().toISOString();
    sample.lastProgressAt = null;
    sample.durationMs = Date.parse(sample.endedAt) - Date.parse(startedAt);
    return { sample, failures };
  }

  startedAt = context.now().toISOString();
  // The cache key is context + prompt + model + harness. The sample index is
  // part of it: four samples are four generations, never one reused four times.
  // The arm is part of it too: two arms with identical skills must still be two
  // generations, or a reused answer would manufacture a tie. Concurrency is part
  // of it because co-running samples can see each other's workspaces.
  const cacheKey = context.cache
    ? sha256(
        JSON.stringify({
          harness: context.cache.harness,
          concurrency: context.cache.concurrency,
          model: context.model,
          thinking: context.thinking,
          maxTimeSec: context.timeoutSeconds,
          preload: context.preload,
          prompt: item.scenario.task,
          target: item.targetKey,
          arm: arm.name,
          skills: arm.hashes,
          workspace: await workspaceHash(cwd),
          sample: item.sampleIndex,
        }),
      )
    : null;
  const cachePath = context.cache && cacheKey ? join(context.cache.dir, `${cacheKey}.json`) : null;
  let cached: CachedRun | null = null;
  if (cachePath && !context.cache!.force) {
    try {
      cached = CachedRun.parse(JSON.parse(await readFile(cachePath, "utf8")));
    } catch (cause) {
      // A malformed or schema-invalid file is a miss: regenerate and overwrite it.
      const invalid = cause instanceof SyntaxError || cause instanceof z.ZodError;
      const missing = cause instanceof Error && "code" in cause && cause.code === "ENOENT";
      if (!invalid && !missing) throw cause;
    }
  }
  let attempt: RetryResult<RunOutcome>;
  if (cached) {
    attempt = { value: cached.outcome, attempts: cached.attempts, failures: [] };
  } else {
    try {
      attempt = await withRetry(
        async () =>
          await context.runner({
            prompt: item.scenario.task,
            model: context.model,
            cwd,
            arm: arm.name,
            profile: context.profile?.name ?? null,
            maxTimeSec: context.timeoutSeconds,
            thinking: context.thinking,
            systemPrompt,
          }),
        { stage: "omp-run", model: context.model, sleep: context.sleep },
      );
    } catch (cause) {
      const exhausted = cause as Error & { attempts?: Attempt[]; failures?: Failure[] };
      const reported = exhausted.failures ?? [failureOf("omp-run", cause)];
      failures.push(...reported);
      const sample = errorSample(id, item, arm, reported);
      sample.attempts = exhausted.attempts ?? [];
      sample.startedAt = startedAt;
      sample.endedAt = context.now().toISOString();
      sample.lastProgressAt = null;
      sample.durationMs = Date.parse(sample.endedAt) - Date.parse(startedAt);
      const reason = infrastructureReason(reported);
      if (reason) {
        sample.infrastructure = true;
        sample.infrastructureReason = reason;
      }
      if (cacheKey) Object.assign(sample, { cache: { hit: false, key: cacheKey } });
      return { sample, failures };
    }
    // Only a concluded, uninterrupted run is kept: a failure is always tried again.
    if (
      cachePath &&
      attempt.value.conclusion.status === "concluded" &&
      !infrastructureReason(attempt.failures)
    ) {
      const record: CachedRun = {
        outcome: attempt.value,
        attempts: attempt.attempts,
        durationMs: Date.parse(context.now().toISOString()) - Date.parse(startedAt),
      };
      await mkdir(context.cache!.dir, { recursive: true });
      // Write then rename, so an interrupted write never leaves a half file under the key.
      const partial = `${cachePath}.${process.pid}.${sha256(id).slice(0, 8)}.tmp`;
      await writeFile(partial, JSON.stringify(record));
      await rename(partial, cachePath);
    }
  }
  failures.push(...attempt.failures);

  const endedAt = context.now().toISOString();
  const { conclusion, stream } = attempt.value;
  const transcriptPath = context.artifactsDir
    ? await storeTranscript(context.artifactsDir, id, stream, conclusion.finalText)
    : null;
  if (conclusion.status === "error") {
    // The process returned a transcript, but generation failed. Preserve that
    // evidence and correct the attempt outcome without rerunning the sample.
    const lastAttempt = attempt.attempts.at(-1)!;
    const message = conclusion.errorMessage ?? "OMP reported a terminal error";
    const failure: Failure = {
      stage: "omp-run",
      // Only the connection drop OMP was observed to report is a transport
      // failure; any other terminal error (a refused request, a provider
      // fault) stays explicit but unclassified rather than guessed.
      kind: SOCKET_CLOSED.test(message) ? "transport" : "unknown",
      retryable: false,
      attempt: lastAttempt.attempt,
      message,
    };
    lastAttempt.status = "failed";
    lastAttempt.failure = failure;
    attempt.failures.push(failure);
    failures.push(failure);
  }
  const reason = infrastructureReason(attempt.failures);
  const stalled = !reason && suspectedStall(attempt.value, startedAt, endedAt);
  let quality: SampleQuality | null = null;
  if (conclusion.status === "concluded" && !reason) {
    try {
      const judged = await context.judge(
        { ...conclusion, processEvidence: attempt.value.stream },
        item.scenario,
      );
      quality = {
        decided: judged.decided,
        met: judged.met,
        unknown: judged.unknown,
        score: judged.qualityScore,
      };
    } catch (cause) {
      failures.push(failureOf("judge", cause));
      quality = EMPTY_QUALITY;
    }
  }

  return {
    sample: {
      id,
      scenario: item.scenario.id,
      target: item.targetKey,
      arm: arm.name,
      status: conclusion.status,
      durationMs: cached ? cached.durationMs : Date.parse(endedAt) - Date.parse(startedAt),
      startedAt,
      endedAt,
      lastProgressAt: attempt.value.lastProgressAt ?? null,
      ...(reason ? { infrastructure: true, infrastructureReason: reason } : {}),
      ...(stalled ? { suspectedStall: true } : {}),
      stopReason: conclusion.stopReason,
      answerRef: conclusion.finalText ? `sha256:${sha256(conclusion.finalText)}` : null,
      attempts: attempt.attempts,
      failures: attempt.failures,
      transcriptPath,
      verifier: null,
      quality,
      ...(cacheKey ? { cache: { hit: cached !== null, key: cacheKey } } : {}),
    },
    failures,
  };
}

function errorSample(id: string, item: PlanItem, arm: Arm, failures: Failure[]): Sample {
  return {
    id,
    scenario: item.scenario.id,
    target: item.targetKey,
    arm: arm.name,
    status: "error",
    durationMs: 0,
    stopReason: null,
    answerRef: null,
    attempts: [],
    failures,
    verifier: null,
    quality: null,
  };
}

/** The default runner: a real hermetic OMP call. */
const ompRunner =
  (profile: Profile, spawnImpl?: RunOptions["spawnImpl"]): Runner =>
  async (request) => {
    const result = await ompRun({
      prompt: request.prompt,
      model: request.model,
      systemPrompt: request.systemPrompt,
      cwd: request.cwd,
      profile,
      thinking: request.thinking,
      maxTimeSec: request.maxTimeSec,
      spawnImpl,
    });
    return result;
  };

/** Run every scenario of every selected target under one arm. */
export async function evaluateTargets(
  options: EvaluateOptions = {},
  deps: EvaluateDeps = {},
): Promise<Run> {
  const model = await resolveOmpModel(options.model ?? DEFAULT_MODEL);
  return await evaluateArm(options, deps, model);
}

async function evaluateArm(
  options: EvaluateOptions,
  deps: EvaluateDeps,
  model: string,
  preflight?: ModelPreflight,
): Promise<Run> {
  const now = deps.now ?? (() => new Date());
  const root = options.root ?? "skills";
  const targets = options.targets ?? (await selectTargets({ selectors: options.selectors, root }));
  if (targets.length === 0) {
    const error = new Error("no target matched the selectors") as Error & { kind?: string };
    error.kind = "configuration";
    throw error;
  }
  const partition = options.partition ?? "development";
  const scenarios = (options.scenarios ?? []).filter(
    (scenario) => scenario.partition === partition,
  );
  if (scenarios.length === 0)
    throw Object.assign(new Error("no scenario matched the selected partition"), {
      kind: "configuration",
    });
  const armName = options.arm ?? "single";
  const arm =
    options.preparedArm ??
    (await materializeArm(armName, options.armRef ?? "worktree", targets, { root, deps }));
  const plan = buildPlan(targets, scenarios, options.samples ?? 1);

  const profile = deps.runner
    ? null
    : await buildOmpProfile({
        model,
        name: `vloop-${armName}-${process.pid}`,
        thinking: (options.thinking ?? "off") as "off",
        skillDirectories: arm.dir ? [arm.dir] : [],
      });
  const harness = await harnessIdentity(deps.runner ? "injected" : "omp");
  const execution = {
    concurrency: Math.max(1, options.concurrency ?? 1),
    samplesPerArm: options.samples ?? 1,
    timeoutSeconds: options.timeoutSeconds ?? 600,
    thinking: options.thinking ?? "off",
    preload: options.preload ?? "off",
    harness,
  };
  const context: SampleContext = {
    model,
    profile,
    timeoutSeconds: execution.timeoutSeconds,
    thinking: execution.thinking,
    preload: execution.preload,
    root,
    workspaceRoot: options.workspaceRoot ?? (await scratchDir(`vloop-ws-${armName}`)),
    artifactsDir: options.artifactsDir ?? null,
    // The profile is null only when a runner was injected.
    runner: deps.runner ?? ompRunner(profile!, deps.spawnImpl),
    sleep: deps.sleep,
    judge: deps.judge ?? judgeScenarioSample,
    now,
    cache: options.cacheDir
      ? {
          dir: options.cacheDir,
          force: options.force ?? false,
          concurrency: execution.concurrency,
          harness: sha256(JSON.stringify(harness)),
        }
      : null,
  };

  const samples: Sample[] = [];
  const failures: Failure[] = [];
  try {
    preflight ??= await preflightOmpModel(model, {
      ...deps.preflight,
      profile: profile ?? undefined,
      spawnImpl: deps.spawnImpl,
    });
    // Sample-major order: every task's first sample, then every task's second.
    // A slot with no task free to run retires; fewer tasks than slots means fewer at once.
    const order = plan
      .map((item, index) => ({ item, index }))
      .sort((a, b) => a.item.sampleIndex - b.item.sampleIndex || a.index - b.index);
    const slots = Math.max(1, Math.min(options.concurrency ?? 1, order.length));
    const inFlight = new Set<string>();
    const outcomes: Array<{ sample: Sample; failures: Failure[] }> = [];
    let next = 0;
    const worker = async (): Promise<void> => {
      while (next < order.length) {
        // Take the first queued sample whose task is not already running.
        const pick = order.findIndex(
          (entry, position) => position >= next && !inFlight.has(entry.item.scenario.id),
        );
        if (pick === -1) return;
        [order[next], order[pick]] = [order[pick]!, order[next]!];
        const { item, index } = order[next++]!;
        inFlight.add(item.scenario.id);
        // A sample gets a parent of its own and leaves nothing behind: a later
        // sample, in either arm, must not be able to read or copy its answer.
        const workspaceRoot = await mkdtemp(join(context.workspaceRoot, "sample-"));
        try {
          outcomes[index] = await runOneSample(item, arm, { ...context, workspaceRoot });
        } finally {
          await removeDir(workspaceRoot);
          inFlight.delete(item.scenario.id);
        }
      }
    };
    await Promise.all(Array.from({ length: slots }, worker));
    for (const outcome of outcomes) {
      samples.push(outcome.sample);
      failures.push(...outcome.failures);
    }
  } finally {
    if (profile) await removeOmpProfile(profile);
    if (!options.workspaceRoot) await removeDir(context.workspaceRoot);
  }

  return validated("vloop/run", {
    ranAt: now().toISOString(),
    command: options.command ?? "evaluate",
    model,
    partition,
    preflight,
    targets: targets.map(targetKeyOf),
    samples,
    failures,
    judge: options.judge ?? judgeIdentity(),
    provenance: { arms: { [arm.name]: { ref: arm.ref, hashes: arm.hashes } }, execution },
  });
}

export type PairedOptions = EvaluateOptions & {
  /** Where the baseline reads its files; `HEAD` by default. */
  baselineRef?: ArmRef;
  /** Where the candidate reads its files; the working tree by default. */
  candidateRef?: ArmRef;
};

/**
 * Run both arms over one shared plan and return one run holding both.
 *
 * The plan, model, timeout, thinking, workspace seed, and sample count are
 * computed once and handed to both arms, so a difference in the numbers can
 * only come from the files.
 */
export async function runPairedBaseline(
  options: PairedOptions = {},
  deps: EvaluateDeps = {},
): Promise<Run> {
  const now = deps.now ?? (() => new Date());
  const root = options.root ?? "skills";
  const model = await resolveOmpModel(options.model ?? DEFAULT_MODEL);
  const targets = options.targets ?? (await selectTargets({ selectors: options.selectors, root }));
  const shared: EvaluateOptions = { ...options, targets, root, command: "compare" };
  // Each arm's skill copy exists only while that arm runs. An agent that walks
  // the temp directory must not find the other arm's skill text: in a no-skill
  // control that would quietly hand it the very guidance being measured.
  const baseline = await materializeArm("baseline", options.baselineRef ?? "HEAD", targets, {
    root,
    deps,
  });
  let baselineRun: Run;
  try {
    baselineRun = await evaluateArm(
      { ...shared, arm: "baseline", preparedArm: baseline },
      deps,
      model,
    );
  } finally {
    if (baseline.dir) await removeDir(baseline.dir);
  }
  const candidate =
    options.preparedArm ??
    (await materializeArm("candidate", options.candidateRef ?? "worktree", targets, {
      root,
      deps,
    }));
  let candidateRun: Run;
  try {
    candidateRun = await evaluateArm(
      { ...shared, arm: "candidate", preparedArm: candidate },
      deps,
      model,
      baselineRun.preflight,
    );
  } finally {
    if (!options.preparedArm && candidate.dir) await removeDir(candidate.dir);
  }

  return validated("vloop/run", {
    ranAt: now().toISOString(),
    command: "compare",
    model: baselineRun.model,
    partition: baselineRun.partition,
    preflight: baselineRun.preflight,
    targets: baselineRun.targets,
    samples: [...baselineRun.samples, ...candidateRun.samples],
    failures: [...baselineRun.failures, ...candidateRun.failures],
    judge: baselineRun.judge,
    provenance: {
      arms: {
        baseline: { ref: baseline.ref, hashes: baseline.hashes },
        candidate: { ref: candidate.ref, hashes: candidate.hashes },
      },
      // Both arms share the same options, so the baseline's conditions are the run's.
      execution: baselineRun.provenance?.execution,
    },
  });
}

type ArmTotals = {
  requested: number;
  concluded: number;
  truncated: number;
  lost: number;
  error: number;
};

type QualityTotals = { met: number; decided: number; unknown: number };

const completionOf = (samples: Sample[]): ArmTotals => {
  const eligible = samples.filter((sample) => !sample.infrastructure);
  return {
    requested: eligible.length,
    concluded: eligible.filter((sample) => sample.status === "concluded").length,
    truncated: eligible.filter((sample) => sample.status === "truncated").length,
    lost: eligible.filter((sample) => sample.status === "lost").length,
    error: eligible.filter((sample) => sample.status === "error").length,
  };
};

/** Quality counts only concluded answers: no concluded answer, no denominator. */
function qualityOf(samples: Sample[]): QualityTotals {
  const totals: QualityTotals = { met: 0, decided: 0, unknown: 0 };
  for (const sample of samples) {
    if (sample.infrastructure || sample.status !== "concluded" || !sample.quality) continue;
    totals.met += sample.quality.met;
    totals.decided += sample.quality.decided;
    totals.unknown += sample.quality.unknown.length;
  }
  return totals;
}

const rate = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null);

const deltaOf = (candidate: number | null, baseline: number | null): number | null =>
  candidate === null || baseline === null ? null : candidate - baseline;

export type CompareOptions = {
  scope?: Comparison["scope"];
  now?: () => Date;
};

/**
 * Turn one paired run into a comparison.
 *
 * Completion and quality are reported side by side and never folded into one
 * score, because an arm that answers less often and better is not the same
 * result as one that answers more often and worse.
 */
export function compareRun(run: Run, options: CompareOptions = {}): Comparison {
  const now = options.now ?? (() => new Date());
  const arms = (
    run.provenance as
      | { arms?: Record<string, { ref: string; hashes: Record<string, string> }> }
      | undefined
  )?.arms;
  const byArm = (name: string): Sample[] => run.samples.filter((sample) => sample.arm === name);
  const baselineSamples = byArm("baseline");
  const candidateSamples = byArm("candidate");

  const baselineCompletion = completionOf(baselineSamples);
  const candidateCompletion = completionOf(candidateSamples);
  const baselineQuality = qualityOf(baselineSamples);
  const candidateQuality = qualityOf(candidateSamples);

  const targets = [...new Set(run.samples.map((sample) => sample.target))];
  const byTarget = targets.map((target) => {
    const baselineForTarget = baselineSamples.filter((sample) => sample.target === target);
    const candidateForTarget = candidateSamples.filter((sample) => sample.target === target);
    return {
      infrastructure: {
        baseline: baselineForTarget.filter((sample) => sample.infrastructure).length,
        candidate: candidateForTarget.filter((sample) => sample.infrastructure).length,
      },
      target,
      completion: {
        baseline: completionOf(baselineForTarget),
        candidate: completionOf(candidateForTarget),
      },
      quality: {
        baseline: qualityOf(baselineForTarget),
        candidate: qualityOf(candidateForTarget),
      },
    };
  });

  return validated("vloop/comparison", {
    ranAt: now().toISOString(),
    model: run.model,
    partition: run.partition,
    judge: run.judge,
    decisive: judgeIsDecisive(run.judge.model),
    baseline: { ref: arms?.baseline?.ref ?? "unknown", hashes: arms?.baseline?.hashes ?? {} },
    candidate: { ref: arms?.candidate?.ref ?? "unknown", hashes: arms?.candidate?.hashes ?? {} },
    runRefs: [`sha256:${sha256(JSON.stringify(run.samples))}`],
    infrastructure: {
      baseline: baselineSamples.filter((sample) => sample.infrastructure).length,
      candidate: candidateSamples.filter((sample) => sample.infrastructure).length,
    },
    suspectedStalls: run.samples
      .filter((sample) => sample.suspectedStall && !sample.infrastructure)
      .map((sample) => ({
        id: sample.id,
        arm: sample.arm,
        target: sample.target,
        startedAt: sample.startedAt,
        endedAt: sample.endedAt,
        lastProgressAt: sample.lastProgressAt,
      })),
    completionDelta: {
      baseline: baselineCompletion,
      candidate: candidateCompletion,
      delta: deltaOf(
        rate(candidateCompletion.concluded, candidateCompletion.requested),
        rate(baselineCompletion.concluded, baselineCompletion.requested),
      ),
    },
    qualityDelta: {
      baseline: baselineQuality,
      candidate: candidateQuality,
      delta: deltaOf(
        rate(candidateQuality.met, candidateQuality.decided),
        rate(baselineQuality.met, baselineQuality.decided),
      ),
    },
    byTarget,
    failures: run.failures,
    // One model and one configuration screen a change; they do not establish
    // that it transfers. Only a second executor may widen this.
    scope: options.scope ?? "configuration-local",
  });
}
