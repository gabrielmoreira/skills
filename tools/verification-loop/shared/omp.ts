/**
 * The model boundary: this file runs OMP.
 *
 * Spec: 05-result-judging/PSEUDO.md (D0) and 06-loop/PSEUDO.md ("Model
 * adapter"). Everything that spawns an agent, builds the hermetic profile,
 * resolves a selector, or reads a transcript lives here, so no phase grows its
 * own copy of the runner. OMP generates and executes; it never scores.
 *
 * A sample concludes only on terminal `stop` carrying final text, so a
 * truncated reasoning fragment can never be read as an answer.
 */
import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chmod, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { OmpModels, type ModelPreflight } from "./contracts.ts";

const exec = promisify(execFile);

export type CompletionStatus = "concluded" | "truncated" | "lost" | "error";

export type Conclusion = {
  status: CompletionStatus;
  stopReason: string | null;
  finalText: string;
  /** Original error reported by OMP; never inferred from timeout or missing text. */
  errorMessage?: string;
};

type TerminalMessage = {
  role?: string;
  stopReason?: string | null;
  errorMessage?: string;
  content?: { type?: string; text?: string }[];
};

/**
 * Classify a JSONL stream from its last terminal event, failing closed.
 * Terminal model errors are explicit failures; aborts and length limits remain
 * truncated. Process failures outside the transcript belong to the runner seam.
 */
export function conclusionState(stream: string): Conclusion {
  const lines = String(stream).trimEnd().split("\n");
  for (let index = lines.length - 1; index >= 0; index--) {
    let event: {
      isTerminal?: boolean;
      message?: TerminalMessage;
      messages?: TerminalMessage[];
    } & TerminalMessage;
    try {
      event = JSON.parse(lines[index]!);
    } catch {
      continue;
    }
    if (!event?.isTerminal) continue;
    // `agent_end` carries the whole conversation; the answer is its last assistant message.
    const lastAssistant = event.messages?.findLast((entry) => entry.role === "assistant");
    const message: TerminalMessage = event.message ?? lastAssistant ?? event;
    const stopReason = message.stopReason ?? null;
    const finalText = (message.content ?? [])
      .filter((part) => part?.type === "text" && typeof part.text === "string")
      .map((part) => part.text!.trim())
      .filter(Boolean)
      .join("\n");
    if (stopReason === "stop" && finalText) return { status: "concluded", stopReason, finalText };
    // OMP reports a provider or connection failure as a terminal error with its
    // message; a bare `error` without one stays truncated, as before.
    if (stopReason === "error" && message.errorMessage)
      return { status: "error", stopReason, finalText: "", errorMessage: message.errorMessage };
    if (stopReason && stopReason !== "stop")
      return { status: "truncated", stopReason, finalText: "" };
    return { status: "lost", stopReason, finalText: "" };
  }
  if (/"type"\s*:\s*"harness_timeout"/.test(String(stream)))
    return { status: "truncated", stopReason: "harness_timeout", finalText: "" };
  return { status: "lost", stopReason: null, finalText: "" };
}

export type DiscoveredModel = { id: string; provider: string; selector: string };
export type ModelDeps = { ompModels?: () => Promise<unknown> };

/** The one default generator: Splash, as OMP currently names it. Change it here only. */
export const DEFAULT_MODEL = "qwen-mac/qwen3.8-27b-splash-224k";

/**
 * Resolve an exact OMP model id, or a provider shorthand matching exactly one
 * discovered model. Ambiguity is an error rather than a pick, because a
 * silently chosen model makes every later number unattributable.
 */
export async function resolveOmpModel(selector: string, deps: ModelDeps = {}): Promise<string> {
  if (selector.includes("/")) return selector;
  let models: DiscoveredModel[];
  try {
    const document = deps.ompModels
      ? await deps.ompModels()
      : JSON.parse(
          (
            await exec("omp", ["models", "--json"], {
              timeout: 60_000,
              maxBuffer: 16 * 1024 * 1024,
            })
          ).stdout,
        );
    models = OmpModels.parse(document).models;
  } catch (cause) {
    throw modelError(
      "MODEL_DISCOVERY_FAILED",
      `cannot list omp models: ${(cause as Error).message}`,
    );
  }
  const matching = models.filter((model) => model.provider === selector);
  if (matching.length === 1) return matching[0]!.selector;
  if (matching.length === 0)
    throw modelError("MODEL_NOT_FOUND", `no model discovered for provider "${selector}"`);
  throw modelError(
    "MODEL_AMBIGUOUS",
    `ambiguous provider shorthand "${selector}"; matches:\n${matching.map((model) => `  ${model.selector}`).join("\n")}`,
    matching.map((model) => model.selector),
  );
}

function modelError(code: string, message: string, models?: string[]): Error {
  const error = new Error(message) as Error & { code: string; kind: string; models?: string[] };
  error.code = code;
  error.kind = "model";
  if (models) error.models = models;
  return error;
}

export type PreflightDeps = {
  modelsPath?: string;
  profile?: string;
  spawnImpl?: RunOptions["spawnImpl"];
  runner?: (options: RunOptions) => Promise<Pick<RunResult, "conclusion">>;
};

/** Read only the selected provider's baseUrl for optional host attribution. */
function providerBaseUrl(text: string, provider: string): string | null {
  const scalar = (value: string): string | null => {
    const trimmed = value.trim();
    if (trimmed.startsWith('"')) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        return typeof parsed === "string" ? parsed : null;
      } catch {
        return null;
      }
    }
    if (/^'[^']*(?:''[^']*)*'$/.test(trimmed)) return trimmed.slice(1, -1).replaceAll("''", "'");
    return /^[a-zA-Z0-9][^\s#]*$/.test(trimmed) ? trimmed : null;
  };
  let inProviders = false;
  let mappingIndent: number | null = null;
  let providerIndent: number | null = null;
  let fieldIndent: number | null = null;
  let baseUrl: string | null = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    if (!inProviders) {
      if (/^providers:\s*(?:#.*)?$/.test(line)) inProviders = true;
      continue;
    }
    if (/^\S/.test(line)) break;
    if (line.includes("\t")) return null;
    const indent = line.length - line.trimStart().length;
    if (mappingIndent === null) mappingIndent = indent;
    if (providerIndent === null) {
      if (indent !== mappingIndent) continue;
      const match = /^\s+([^:]+):\s*(?:#.*)?$/.exec(line);
      if (match && scalar(match[1]!) === provider) providerIndent = indent;
      continue;
    }
    if (indent <= providerIndent) break;
    if (fieldIndent === null) fieldIndent = indent;
    if (indent !== fieldIndent) continue;
    const field = /^\s+baseUrl:\s*(.*?)\s*(?:\s+#.*)?$/.exec(line);
    if (!field) continue;
    if (baseUrl !== null) return null;
    baseUrl = scalar(field[1]!);
  }
  return baseUrl;
}

/** One tiny generation through OMP's own auth and provider path, before samples. */
export async function preflightOmpModel(
  model: string,
  deps: PreflightDeps = {},
): Promise<ModelPreflight> {
  const checkedAt = new Date().toISOString();
  let host: string | null = null;
  try {
    const text = await readFile(
      deps.modelsPath ?? join(homedir(), ".omp", "agent", "models.yml"),
      "utf8",
    );
    const baseUrl = providerBaseUrl(text, model.slice(0, model.indexOf("/")));
    if (baseUrl) {
      const url = new URL(baseUrl);
      if (
        ["http:", "https:"].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash
      )
        host = url.host;
    }
  } catch {
    /* Host metadata is optional; OMP alone establishes readiness. */
  }
  const cwd = await scratchDir("vloop-readiness");
  let ownProfile: Profile | null = null;
  try {
    if (!deps.profile && !deps.runner)
      ownProfile = await buildOmpProfile({ model, thinking: "off" });
    const started = Date.now();
    const result = await (deps.runner ?? ompRun)({
      model,
      profile: deps.profile ?? ownProfile?.name,
      prompt: "Reply with the single word: ready",
      thinking: "off",
      maxTimeSec: 120,
      cwd,
      spawnImpl: deps.spawnImpl,
    });
    const conclusion = result.conclusion;
    if (conclusion.status !== "concluded") {
      throw modelError(
        "MODEL_NOT_READY",
        `MODEL_NOT_READY: model ${model}${host ? `, host ${host}` : ""}, status ${conclusion.status}, stopReason ${conclusion.stopReason ?? "none"}${conclusion.errorMessage ? `, ${conclusion.errorMessage}` : ""}`,
      );
    }
    return { model, host, status: "ready", readyMs: Date.now() - started, checkedAt };
  } catch (cause) {
    if (cause instanceof Error && "code" in cause && cause.code === "MODEL_NOT_READY") throw cause;
    throw modelError(
      "MODEL_NOT_READY",
      `MODEL_NOT_READY: model ${model}${host ? `, host ${host}` : ""}, status error, stopReason process_error`,
    );
  } finally {
    await removeDir(cwd);
    if (ownProfile) await removeOmpProfile(ownProfile);
  }
}

export type ProfileOptions = {
  /** Exact model selector; every executable role is pinned to it. */
  model: string;
  /** Profile directory name under ~/.omp/profiles. */
  name?: string;
  thinking?: "off" | "auto" | "low" | "medium" | "high";
  /** Skill directories the run may load; empty means the control arm. */
  skillDirectories?: string[];
  home?: string;
};

export type Profile = { name: string; dir: string; config: string };

const ROLES = [
  "default",
  "task",
  "smol",
  "slow",
  "plan",
  "deep",
  "economical-deep",
  "review",
  "advisor",
];

/**
 * Build the hermetic profile a run executes under.
 *
 * Every executable role is pinned to the one model, fallback is off, and every
 * other skill source is silenced. Without this the user's own AGENTS.md is
 * loaded and its routing table already names these skills, so the run measures
 * the instructions rather than the skill.
 */
export async function buildOmpProfile(options: ProfileOptions): Promise<Profile> {
  const home = join(options.home ?? homedir(), ".omp");
  const profiles = join(home, "profiles");
  await mkdir(profiles, { recursive: true });
  const name = options.name ?? `vloop-${randomUUID()}`;
  if (!/^vloop-[a-z0-9_-]{1,57}$/.test(name)) {
    throw new Error(
      "generated profile names must start with vloop- and use lowercase letters, digits, underscores or hyphens",
    );
  }
  const dir = join(profiles, name);
  await mkdir(dir);
  const skills = options.skillDirectories ?? [];
  const config = [
    "# generated by vloop; OMP generates, Jev judges",
    "modelRoles:",
    ...ROLES.map(
      (role) => `  ${role}: ${JSON.stringify(`${options.model}:${options.thinking ?? "off"}`)}`,
    ),
    "temperature: 0",
    "retry:",
    "  enabled: false",
    "  modelFallback: false",
    "extensions: []",
    "disabledExtensions:",
    ...["user", "project"].flatMap((level) =>
      ["AGENTS.md", "CLAUDE.md", "GEMINI.md", "copilot-instructions.md"].map(
        (filename) => `  - context-file:${level}:${filename}`,
      ),
    ),
    "memories:",
    "  enabled: false",
    "mcp:",
    "  enableProjectConfig: false",
    "tools:",
    "  xdev: false",
    // find calls a paid semantic backend; when its credits ran out (pilot-01,
    // 2026-10-03) the agent's toolset depended on an account balance.
    "find:",
    "  enabled: off",
    "startup:",
    "  checkUpdate: false",
    "  setupWizard: false",
    "  showSplash: false",
    "  changelogMode: hidden",
    "  quiet: true",
    "skills:",
    `  enabled: ${skills.length > 0}`,
    ...[
      "CodexUser",
      "ClaudeUser",
      "ClaudeProject",
      "PiUser",
      "PiProject",
      "AgentsUser",
      "AgentsProject",
    ].map((source) => `  enable${source}: false`),
    `  customDirectories: ${JSON.stringify(skills)}`,
    "",
  ].join("\n");
  try {
    await mkdir(join(dir, "agent"));
    for (const relative of [
      "agent/agent.db",
      "agent/models.yml",
      "agent/models.db",
      "auth-broker.token",
      "auth-gateway.token",
    ]) {
      try {
        const destination = join(dir, relative);
        await copyFile(join(home, relative), destination);
        await chmod(destination, 0o600);
      } catch (cause) {
        if ((cause as NodeJS.ErrnoException).code !== "ENOENT" || relative === "agent/agent.db")
          throw cause;
      }
    }
    await writeFile(join(dir, "agent", "config.yml"), config, { mode: 0o600 });
    return { name, dir, config };
  } catch (cause) {
    await rm(dir, { recursive: true, force: true });
    throw cause;
  }
}

/**
 * The installed OMP build, e.g. `omp/18.4.9`.
 *
 * Part of the agent harness identity: the same prompt under a different OMP is
 * a different run, so a cached sample must not survive an upgrade.
 */
export async function ompVersion(): Promise<string> {
  const { stdout } = await exec("omp", ["--version"], { timeout: 60_000 });
  const version = stdout.trim();
  if (!version) throw new Error("omp --version printed nothing");
  return version;
}

export type RunOptions = {
  prompt: string;
  model: string;
  cwd: string;
  profile?: string;
  configOverlay?: string;
  thinking?: string;
  /** Seconds the agent may take. The harness deadline is derived from it. */
  maxTimeSec?: number;
  rules?: boolean;
  /** Text appended to the agent's system prompt, such as a skill loaded before the task. */
  systemPrompt?: string;
  spawnImpl?: (command: string, args: string[], options: SpawnOptions) => ChildProcess;
};

export type RunResult = {
  stream: string;
  conclusion: Conclusion;
  timedOut: boolean;
  lastProgressAt: string | null;
};

/**
 * The agent's environment: the parent's, without what only the judge needs.
 *
 * An agent under test can run `env`, and its tool output goes to the
 * generator's provider. The judge's key has no business there.
 */
function agentEnvironment(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const name of Object.keys(env)) {
    if (name === "OPENROUTER_API_KEY" || name.startsWith("VLOOP_JUDGE_")) delete env[name];
  }
  return env;
}

/**
 * Execute one agent run and return its transcript.
 *
 * The child's own `--max-time` is a request, not a guarantee: a model that
 * accepts the connection and never answers leaves `close` unfired forever, so
 * a hard deadline turns an unbounded stall into one truncated sample.
 */
export async function ompRun(options: RunOptions): Promise<RunResult> {
  const spawnImpl = options.spawnImpl ?? spawn;
  const maxTimeSec = options.maxTimeSec ?? 600;
  const deadlineMs = (maxTimeSec * 2 + 30) * 1000;
  const args = [
    "-p",
    options.prompt,
    "--model",
    options.model,
    "--thinking",
    options.thinking ?? "off",
    "--cwd",
    options.cwd,
    "--mode",
    "json",
    "--max-time",
    String(maxTimeSec),
    "--no-session",
    "--no-extensions",
  ];
  if (options.profile) args.push("--profile", options.profile);
  if (options.configOverlay) args.push("--config", options.configOverlay);
  if (!options.rules) args.push("--no-rules");
  if (options.systemPrompt) args.push("--append-system-prompt", options.systemPrompt);

  const { promise, resolve, reject } = Promise.withResolvers<RunResult>();
  const child = spawnImpl("omp", args, {
    stdio: ["ignore", "pipe", "pipe"],
    env: agentEnvironment(),
  });
  let stream = "";
  let lastProgressAt: string | null = null;
  const pending = { stdout: "", stderr: "" };
  const pendingAt: Record<"stdout" | "stderr", string | null> = { stdout: null, stderr: null };
  const receive = (source: "stdout" | "stderr", chunk: Buffer): void => {
    if (settled) return;
    const text = chunk.toString();
    stream += text;
    pending[source] += text;
    pendingAt[source] = new Date().toISOString();
    const newline = pending[source].lastIndexOf("\n");
    if (newline >= 0) {
      lastProgressAt = pendingAt[source];
      pending[source] = pending[source].slice(newline + 1);
    }
  };
  let settled = false;
  const finish = (timedOut: boolean): void => {
    if (settled) return;
    settled = true;
    if (!timedOut) {
      for (const source of ["stdout", "stderr"] as const) {
        const arrivedAt = pendingAt[source];
        if (pending[source] && arrivedAt && (!lastProgressAt || arrivedAt > lastProgressAt))
          lastProgressAt = arrivedAt;
      }
    }
    clearTimeout(timer);
    resolve({ stream, conclusion: conclusionState(stream), timedOut, lastProgressAt });
  };
  const timer = setTimeout(() => {
    child.kill("SIGKILL");
    stream += `\n{"type":"harness_timeout","afterMs":${deadlineMs}}\n`;
    finish(true);
  }, deadlineMs);
  child.stdout?.on("data", (chunk: Buffer) => receive("stdout", chunk));
  child.stderr?.on("data", (chunk: Buffer) => receive("stderr", chunk));
  child.on("error", (error) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    const failure = error as Error & { kind?: string };
    failure.kind = "process";
    reject(failure);
  });
  child.on("close", () => finish(false));
  return promise;
}

/** Codes Windows returns while a just-exited process still holds a file open. */
const TRANSIENT_LOCK = new Set(["EBUSY", "EPERM", "ENOTEMPTY"]);

export type RemoveDeps = {
  rm?: (dir: string) => Promise<void>;
  sleep?: (ms: number) => Promise<void>;
};

/**
 * Remove a scratch directory or profile tree.
 *
 * On Windows a just-exited agent's files (SQLite handles, a workspace cwd) can
 * stay locked for a moment; seen 2026-10-03 on both a profile and a sample
 * workspace, each of which lost a whole compare. The lock is waited out
 * (about 14 s at most); anything else is rethrown at once.
 */
export async function removeDir(dir: string, deps: RemoveDeps = {}): Promise<void> {
  const remove = deps.rm ?? ((path: string) => rm(path, { recursive: true, force: true }));
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  for (let attempt = 1; ; attempt++) {
    try {
      return await remove(dir);
    } catch (cause) {
      const code = cause instanceof Error && "code" in cause ? cause.code : undefined;
      if (attempt >= 10 || typeof code !== "string" || !TRANSIENT_LOCK.has(code)) throw cause;
      await sleep(250 * attempt);
    }
  }
}

/** Remove a generated profile. Leaving them behind is how ~/.omp fills up. */
export async function removeOmpProfile(profile: Profile): Promise<void> {
  await removeDir(profile.dir);
}

/** A scratch directory for one arm's materialized skills or workspace. */
export async function scratchDir(prefix: string): Promise<string> {
  return await mkdtemp(join(tmpdir(), `${prefix}-`));
}
