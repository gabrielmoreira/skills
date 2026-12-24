import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { assembleState, checkBudget, jev, measureState, STATE_CHAR_BUDGET } from "./jev.ts";
import { loadMetrics, recordRun } from "./metrics.ts";
import {
  buildOmpProfile,
  conclusionState,
  ompRun,
  preflightOmpModel,
  removeDir,
  removeOmpProfile,
  resolveOmpModel,
} from "./omp.ts";
import { INSTRUMENTS } from "./registry.ts";
import { RETRY_BUDGET, unexpected, withRetry } from "./retry.ts";
import { selectTargets } from "./targets.ts";
import { assertCanVote, verdict } from "./verdict.ts";
import { errorResponse, fakeFetch, okJson } from "./testing.ts";

const terminal = (stopReason: string, content: { type: string; text: string }[] = []): string =>
  JSON.stringify({ isTerminal: true, message: { stopReason, content } });

/** What ompRun needs from a profile when the spawned program is a fake. */
const fakeProfile = {
  name: "vloop-fake",
  home: join(tmpdir(), "vloop-fake-home"),
  keyVariable: null,
};

const errno = (code: string): Error => Object.assign(new Error(code), { code });

test("removeDir outlasts a transient Windows lock and rethrows anything else", async () => {
  // Seen 2026-10-03: EBUSY on a just-exited agent's profile, then on a sample
  // workspace; each lost a whole compare.
  const dir = "/nowhere/vloop-x";
  let calls = 0;
  await removeDir(dir, {
    sleep: async () => {},
    rm: async () => {
      if (++calls < 3) throw errno("EBUSY");
    },
  });
  assert.equal(calls, 3, "a lock that clears is waited out");

  await assert.rejects(
    removeDir(dir, {
      sleep: async () => {},
      rm: async () => {
        throw errno("EACCES");
      },
    }),
    /EACCES/,
    "a permission error is not a lock and is not retried",
  );
});

const okResponse = (answers: unknown) => ({
  ok: true,
  status: 200,
  json: async () => ({ answers }),
});

test("a sample concludes only on terminal stop carrying final text", () => {
  assert.deepEqual(
    conclusionState(terminal("stop", [{ type: "text", text: "  Safe to merge.  " }])),
    {
      status: "concluded",
      stopReason: "stop",
      finalText: "Safe to merge.",
    },
  );
  assert.equal(conclusionState(terminal("stop")).status, "lost");
  assert.equal(conclusionState(terminal("aborted")).status, "truncated");
  assert.equal(conclusionState(terminal("error")).status, "truncated");
  const reported = JSON.stringify({
    isTerminal: true,
    message: { stopReason: "error", errorMessage: "socket closed", content: [] },
  });
  assert.deepEqual(conclusionState(reported), {
    status: "error",
    stopReason: "error",
    finalText: "",
    errorMessage: "socket closed",
  });
  assert.equal(conclusionState("not json\n").status, "lost");
  assert.equal(conclusionState('{"type":"harness_timeout","afterMs":1}').status, "truncated");
});

test("the real OMP terminal event, agent_end, concludes from its last assistant message", () => {
  // Shape captured from a live run (2026-10-01): `messages`, not `message`,
  // with thinking before text. Reading the event itself lost a finished answer.
  const agentEnd = JSON.stringify({
    type: "agent_end",
    isTerminal: true,
    messages: [
      { role: "user", content: [{ type: "text", text: "add retry" }] },
      {
        role: "assistant",
        stopReason: "stop",
        content: [
          { type: "thinking", thinking: "plan" },
          { type: "text", text: "No payment client exists here." },
        ],
      },
    ],
  });
  assert.deepEqual(conclusionState(`{"type":"turn_end"}\n${agentEnd}`), {
    status: "concluded",
    stopReason: "stop",
    finalText: "No payment client exists here.",
  });
});

test("an exact selector passes through and a shorthand needs exactly one match", async () => {
  assert.equal(
    await resolveOmpModel("splash-mac/incoai/Qwen3.8-27B-Splash"),
    "splash-mac/incoai/Qwen3.8-27B-Splash",
  );
  const one = await resolveOmpModel("splash-mac", {
    ompModels: async () => ({
      models: [
        {
          id: "incoai/Qwen3.8-27B-Splash",
          provider: "splash-mac",
          selector: "splash-mac/incoai/Qwen3.8-27B-Splash",
        },
        {
          id: "bonsai2-balanced-128k",
          provider: "qwen-pc",
          selector: "qwen-pc/bonsai2-balanced-128k",
        },
      ],
    }),
  });
  assert.equal(one, "splash-mac/incoai/Qwen3.8-27B-Splash");
  await assert.rejects(
    resolveOmpModel("nope", { ompModels: async () => ({ models: [] }) }),
    (error: Error & { code?: string }) => error.code === "MODEL_NOT_FOUND",
  );
  await assert.rejects(
    resolveOmpModel("dup", {
      ompModels: async () => ({
        models: [
          { id: "a", provider: "dup", selector: "dup/a" },
          { id: "b", provider: "dup", selector: "dup/b" },
        ],
      }),
    }),
    (error: Error & { code?: string }) => error.code === "MODEL_AMBIGUOUS",
  );
});

test("model discovery uses the selector from the real OMP envelope", async () => {
  const selector = await resolveOmpModel("local", {
    ompModels: async () => ({
      models: [{ provider: "local", id: "family/model", selector: "local/family/model" }],
    }),
  });
  assert.equal(selector, "local/family/model");
});

test("the state budget reports a number and refuses an overflow", () => {
  const under = measureState("x".repeat(100));
  assert.equal(under.ok, true);
  assert.equal(under.size, 100);
  assert.throws(
    () => checkBudget("x".repeat(STATE_CHAR_BUDGET + 1)),
    (error: Error & { code?: string }) => error.code === "STATE_OVERFLOW",
  );
  assert.equal(assembleState("short"), "short");
});

test("jev posts state, model and questions, and retries a rate limit", async () => {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const answers = await jev(
    "state text",
    { q1: { type: "noul", instructions: "x" } },
    {
      key: "k",
      backoffMs: 1,
      fetch: (async (url: string, init: { body: string }) => {
        calls.push({ url, body: JSON.parse(init.body) });
        return calls.length === 1
          ? { ok: false, status: 429, text: async () => "" }
          : okResponse({ q1: { noul: 0.9 } });
      }) as unknown as typeof globalThis.fetch,
    },
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[0]!.url, "https://api.typesafe.ai/v1/systemone");
  assert.equal(calls[0]!.body.model, "jev-latest");
  assert.equal(calls[0]!.body.state, "state text");
  assert.equal(answers.q1!.noul, 0.9);
});

test("jev refuses to run without a key and gives up with a coded error", async () => {
  const saved = [process.env.TYPESAFE_AI_API_KEY, process.env.TYPESAFE_API_KEY];
  delete process.env.TYPESAFE_AI_API_KEY;
  delete process.env.TYPESAFE_API_KEY;
  try {
    await assert.rejects(
      jev(
        "s",
        { q: {} },
        { fetch: (async () => okResponse({})) as unknown as typeof globalThis.fetch },
      ),
      (error: Error & { code?: string }) => error.code === "NO_KEY",
    );
    await assert.rejects(
      jev(
        "s",
        { q: {} },
        {
          key: "k",
          backoffMs: 1,
          fetch: (async () => ({
            ok: false,
            status: 429,
            text: async () => "",
          })) as unknown as typeof globalThis.fetch,
        },
      ),
      (error: Error & { code?: string }) => error.code === "JEV_RETRY_EXHAUSTED",
    );
  } finally {
    if (saved[0] !== undefined) process.env.TYPESAFE_AI_API_KEY = saved[0];
    if (saved[1] !== undefined) process.env.TYPESAFE_API_KEY = saved[1];
  }
});

test("a loopback judge gets no credential and the requested model", async () => {
  const { fetch, calls } = fakeFetch(() => okJson({ q: { noul: 0.5 } }));
  await jev(
    "s",
    { q: {} },
    {
      fetch,
      key: "typesafe-secret",
      endpoint: "http://127.0.0.1:11435/v1/systemone",
      model: "winnow:e4b",
    },
  );
  assert.equal(calls[0]!.url, "http://127.0.0.1:11435/v1/systemone");
  assert.equal(calls[0]!.authorization, null);
  assert.equal(calls[0]!.body.model, "winnow:e4b");
});

test("an unapproved judge host is refused before any request", async () => {
  const { fetch, calls } = fakeFetch(() => okJson({}));
  await assert.rejects(
    jev(
      "s",
      { q: {} },
      { fetch, key: "typesafe-secret", endpoint: "https://evil.example/v1/systemone" },
    ),
    (error: Error & { code?: string }) => error.code === "JUDGE_HOST_REFUSED",
  );
  assert.equal(calls.length, 0);
});

test("an OpenRouter judge gets the OpenRouter key, never the TypeSafe one", async () => {
  const saved = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = "or-key";
  try {
    const { fetch, calls } = fakeFetch(() => okJson({}));
    await jev("s", { q: {} }, { fetch, endpoint: "https://openrouter.ai/api/v1/systemone" });
    assert.equal(calls[0]!.authorization, "Bearer or-key");
  } finally {
    if (saved === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = saved;
  }
});

test("credit, key-cap and unreachable judges fail with distinct codes and no retry", async () => {
  for (const [status, code] of [
    [402, "JUDGE_NO_CREDIT"],
    [403, "JUDGE_KEY_CAP"],
  ] as const) {
    const { fetch, calls } = fakeFetch(() => errorResponse(status, "nope"));
    await assert.rejects(
      jev("s", { q: {} }, { fetch, key: "k", backoffMs: 1 }),
      (error: Error & { code?: string }) => error.code === code,
    );
    assert.equal(calls.length, 1);
  }
  const refused = (async () => {
    throw new TypeError("fetch failed");
  }) as unknown as typeof globalThis.fetch;
  await assert.rejects(
    jev("s", { q: {} }, { fetch: refused, endpoint: "http://127.0.0.1:11435/v1/systemone" }),
    (error: Error & { code?: string }) => error.code === "JUDGE_UNREACHABLE",
  );
});

test("a remote judge over plain HTTP is refused before the key leaves", async () => {
  for (const endpoint of [
    "http://api.typesafe.ai/v1/systemone",
    "http://openrouter.ai/api/v1/systemone",
  ]) {
    const { fetch, calls } = fakeFetch(() => okJson({}));
    await assert.rejects(
      jev("s", { q: {} }, { fetch, key: "k", endpoint }),
      (error: Error & { code?: string }) => error.code === "JUDGE_HOST_REFUSED",
    );
    assert.equal(calls.length, 0);
  }
});

test("retries follow the per-kind budget and keep every attempt", async () => {
  let calls = 0;
  const transport = await withRetry(
    async () => {
      calls++;
      if (calls < 3) throw unexpected("transport", "connection reset");
      return "answer";
    },
    { stage: "evaluate", backoffMs: 0, model: "m" },
  );
  assert.equal(transport.value, "answer");
  assert.equal(
    transport.attempts.length,
    3,
    "a success after two failures still reports three attempts",
  );
  assert.equal(transport.failures.length, 2);
  assert.equal(transport.attempts.at(-1)!.status, "succeeded");
  assert.ok(transport.failures.every((failure) => failure.kind === "transport"));
});

test("a configuration failure never retries and carries its attempts out", async () => {
  assert.equal(RETRY_BUDGET.configuration, 1);
  let calls = 0;
  await assert.rejects(
    withRetry(
      async () => {
        calls++;
        throw unexpected("configuration", "no key");
      },
      { stage: "judge", backoffMs: 0 },
    ),
    (error: Error & { failures?: { retryable: boolean }[] }) =>
      calls === 1 && error.failures?.length === 1 && error.failures[0]!.retryable === false,
  );
});

test("selectors expand skill, rule, group and all without duplicates", async () => {
  const root = await mkdtemp(join(tmpdir(), "vloop-targets-"));
  try {
    for (const skill of ["alpha", "beta"]) {
      await mkdir(join(root, skill, "evals"), { recursive: true });
    }
    await writeFile(
      join(root, "alpha", "evals", "manifest.ts"),
      `export default ${JSON.stringify({
        skill: "alpha",
        groups: ["review"],
        scenarios: { development: [], confirmation: [] },
        defaults: { models: ["m"], samples: 1, timeoutSeconds: 600 },
      })};`,
    );
    assert.deepEqual(await selectTargets({ selectors: ["all"], root }), [
      { kind: "skill", skill: "alpha" },
      { kind: "skill", skill: "beta" },
    ]);
    assert.deepEqual(await selectTargets({ selectors: ["group:review"], root }), [
      { kind: "skill", skill: "alpha" },
    ]);
    assert.deepEqual(await selectTargets({ selectors: ["rule:alpha/keep-it.md"], root }), [
      { kind: "rule", skill: "alpha", path: "rules/keep-it.md" },
    ]);
    assert.deepEqual(
      await selectTargets({ selectors: ["skill:alpha", "alpha", "all"], root }),
      [
        { kind: "skill", skill: "alpha" },
        { kind: "skill", skill: "beta" },
      ],
      "the same skill named three ways is still one target",
    );
    await assert.rejects(selectTargets({ selectors: ["rule:alpha"], root }));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("every registry entry points at a spec that exists and only validated ones may vote", async () => {
  for (const [name, entry] of Object.entries(INSTRUMENTS)) {
    await access(new URL(`../${entry.spec}`, import.meta.url));
    assert.ok(
      ["validated", "screen", "unvalidated"].includes(entry.status),
      `${name}: unknown status ${entry.status}`,
    );
  }
  assert.equal(assertCanVote("criteria-lint/axes").phase, 1);
  assert.throws(
    () => assertCanVote("no/such-instrument"),
    (error: Error & { code?: string }) => error.code === "INSTRUMENT_NOT_DECLARED",
  );
});

test("a verdict lists unknown, stamps its instrument, and unknown outranks findings", () => {
  const clean = verdict("criteria-lint", []);
  assert.equal(clean.verdict, "clean");
  assert.equal(clean.meta.instrument, "criteria-lint");
  assert.ok(clean.meta.at);

  const found = verdict("criteria-lint", [
    { checkId: "C-01", severity: "defect", location: "x.ts:1", message: "bad" },
  ]);
  assert.equal(found.verdict, "finding");

  const undecided = verdict("criteria-lint", [], { unknown: ["axis: no answer"] });
  assert.equal(undecided.verdict, "unknown");
  assert.deepEqual(undecided.unknown, ["axis: no answer"]);
});

test("a metric record stores its inputs once by hash and loads back in order", async () => {
  const dir = await mkdtemp(join(tmpdir(), "vloop-metrics-"));
  try {
    const first = await recordRun(dir, {
      tool: "criteria-lint",
      target: "skill:alpha",
      verdict: "clean",
      inputs: [{ name: "SKILL.md", text: "same text" }],
    });
    const second = await recordRun(dir, {
      tool: "criteria-lint",
      target: "skill:beta",
      verdict: "finding",
      inputs: [{ name: "SKILL.md", text: "same text" }],
      judge: { host: "127.0.0.1:11435", model: "winnow:e4b" },
    });
    assert.equal(first.inputs[0]!.sha, second.inputs[0]!.sha, "identical input stored once");
    await writeFile(join(dir, "corrupt.json"), "{ not json");
    const { records, corrupt } = await loadMetrics(dir);
    assert.deepEqual(corrupt, ["corrupt.json"], "unreadable files are named, not dropped");
    assert.deepEqual(
      records.map((record) => record.target),
      ["skill:alpha", "skill:beta"],
    );
    assert.deepEqual(
      records.map((record) => record.judge),
      [null, { host: "127.0.0.1:11435", model: "winnow:e4b" }],
      "judge provenance survives the round trip; no judge stays null",
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("concluded OMP readiness records the configured host and latency", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "vloop-omp-ready-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const modelsPath = join(dir, "models.yml");
  await writeFile(
    modelsPath,
    "providers:\n  local:\n    baseUrl: 'http://host.test/v1/' # endpoint\n",
  );
  const result = await preflightOmpModel("local/family/model", {
    modelsPath,
    runner: async () => ({
      conclusion: { status: "concluded", stopReason: "stop", finalText: "ready" },
    }),
  });
  assert.equal(result.status, "ready");
  assert.equal(result.host, "host.test");
  assert.equal(result.model, "local/family/model");
  assert.ok(Number.isFinite(Date.parse(result.checkedAt)));
  assert.equal(typeof result.readyMs, "number");
});

test("OMP readiness preserves a terminal socket error in its refusal", async (t) => {
  const message = "The socket connection was closed unexpectedly.";
  const dir = await mkdtemp(join(tmpdir(), "vloop-omp-socket-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await assert.rejects(
    preflightOmpModel("local/model", {
      modelsPath: join(dir, "models.yml"),
      runner: async () => ({
        conclusion: { status: "error", stopReason: "error", finalText: "", errorMessage: message },
      }),
    }),
    (error: Error & { code?: string }) =>
      error.code === "MODEL_NOT_READY" &&
      error.message.includes(message) &&
      error.message.includes("status error") &&
      error.message.includes("stopReason error"),
  );
});

test("missing host metadata cannot substitute for a concluded OMP readiness run", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "vloop-omp-no-host-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const modelsPath = join(dir, "models.yml");
  const result = await preflightOmpModel("local/model", {
    modelsPath,
    runner: async () => ({
      conclusion: { status: "concluded", stopReason: "stop", finalText: "ready" },
    }),
  });
  assert.equal(result.status, "ready");
  assert.equal(result.host, null);
});

test("ompRun records stream-line arrival rather than the later process close", async () => {
  const { spawn } = await import("node:child_process");
  const terminal = JSON.stringify({
    isTerminal: true,
    message: { stopReason: "stop", content: [{ type: "text", text: "done" }] },
  });
  // The adapter returns a real child; only the executable is replaced, not stream handling.
  let terminalArrivedAt = 0;
  const spawnScript = () => {
    const child = spawn(
      process.execPath,
      [
        "-e",
        `process.stdout.write('{"type":"agent_start"}\\n'); setTimeout(() => process.stdout.write(${JSON.stringify(terminal)}), 40); setTimeout(() => process.exit(0), 160);`,
      ],
      { stdio: ["pipe", "pipe", "pipe"] },
    );
    child.stdout.on("data", (chunk: Buffer) => {
      if (chunk.toString().includes("isTerminal")) terminalArrivedAt = Date.now();
    });
    return child;
  };
  const result = await ompRun({
    prompt: "unused",
    model: "test/model",
    cwd: process.cwd(),
    profile: fakeProfile,
    spawnImpl: spawnScript,
  });
  assert.equal(result.conclusion.status, "concluded");
  assert.equal(result.timedOut, false);
  assert.ok(result.lastProgressAt);
  assert.ok(
    Date.parse(result.lastProgressAt!) >= terminalArrivedAt,
    "the final unterminated line also counts as progress",
  );
  assert.ok(
    Date.now() - Date.parse(result.lastProgressAt!) >= 80,
    "closing does not rewrite the last line's arrival time",
  );
});

test("ompRun gives the agent a scratch home and only the listed variables", async (t) => {
  const { spawn } = await import("node:child_process");
  const planted = {
    OPENROUTER_API_KEY: "fixture-judge",
    VLOOP_JUDGE_MODEL: "fixture-judge-model",
    VLOOP_FIXTURE_UNLISTED_KEY: "fixture-unlisted",
    VLOOP_FIXTURE_PROVIDER_KEY: "fixture-provider",
  };
  const saved = Object.keys(planted).map((name) => [name, process.env[name]] as const);
  Object.assign(process.env, planted);
  t.after(() => {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  const terminal = JSON.stringify({
    isTerminal: true,
    message: { stopReason: "stop", content: [{ type: "text", text: "done" }] },
  });
  // The agent can run `env`; whatever it sees reaches the generator's provider.
  const environmentWith = async (keyVariable: string | null): Promise<NodeJS.ProcessEnv> => {
    let seen: NodeJS.ProcessEnv | undefined;
    await ompRun({
      prompt: "unused",
      model: "test/model",
      cwd: process.cwd(),
      profile: { ...fakeProfile, keyVariable },
      spawnImpl: ((_command: string, _args: string[], options: { env?: NodeJS.ProcessEnv }) => {
        seen = options.env;
        return spawn(
          process.execPath,
          ["-e", `process.stdout.write(${JSON.stringify(terminal)})`],
          {
            stdio: ["pipe", "pipe", "pipe"],
          },
        );
      }) as never,
    });
    assert.ok(seen, "the agent must get an explicit environment, not the parent's");
    return seen;
  };
  const seen = await environmentWith(null);
  for (const name of Object.keys(planted)) assert.equal(seen[name], undefined, name);
  assert.equal(seen.HOME, fakeProfile.home);
  if (process.platform === "win32") assert.equal(seen.USERPROFILE, fakeProfile.home);
  assert.equal(
    seen.PATH ?? seen.Path,
    process.env.PATH ?? process.env.Path,
    "the agent still needs its PATH",
  );
  const withKey = await environmentWith("VLOOP_FIXTURE_PROVIDER_KEY");
  assert.equal(withKey.VLOOP_FIXTURE_PROVIDER_KEY, "fixture-provider");
  assert.equal(withKey.VLOOP_FIXTURE_UNLISTED_KEY, undefined);
});

test("a profile holds the login of its own provider and nothing else", async (t) => {
  const user = await mkdtemp(join(tmpdir(), "vloop-user-home-"));
  t.after(() => rm(user, { recursive: true, force: true }));
  const agent = join(user, ".omp", "agent");
  await mkdir(agent, { recursive: true });
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(join(agent, "agent.db"));
  db.exec(`CREATE TABLE auth_credentials (provider TEXT, data TEXT);
    CREATE TABLE threads (body TEXT);
    INSERT INTO auth_credentials VALUES ('mine', 'login-mine'), ('other', 'login-other');
    INSERT INTO threads VALUES ('history-text');`);
  db.close();
  await writeFile(
    join(agent, "models.yml"),
    "providers:\n  mine:\n    baseUrl: http://host.test/v1\n    apiKey: literal-mine\n  other:\n    apiKey: literal-other\n",
  );
  await writeFile(join(user, ".omp", "auth-broker.token"), "broker-token");

  const profile = await buildOmpProfile({ model: "mine/model", home: user });
  t.after(() => rm(profile.home, { recursive: true, force: true }));
  assert.ok(!profile.dir.startsWith(user), "the agent's home is not the user's");
  const files = (await readdir(profile.home, { recursive: true, withFileTypes: true })).filter(
    (entry) => entry.isFile(),
  );
  const bytes = (
    await Promise.all(files.map((file) => readFile(join(file.parentPath, file.name), "latin1")))
  ).join("\n");
  for (const kept of ["login-mine", "literal-mine"]) assert.ok(bytes.includes(kept), kept);
  for (const dropped of ["login-other", "literal-other", "history-text", "broker-token"])
    assert.ok(!bytes.includes(dropped), dropped);

  await removeOmpProfile(profile);
  await assert.rejects(access(profile.home), "the login copy must not outlive the run");
});

test("ompRun appends system-prompt text only when it is given", async () => {
  const { spawn } = await import("node:child_process");
  const terminal = JSON.stringify({
    isTerminal: true,
    message: { stopReason: "stop", content: [{ type: "text", text: "done" }] },
  });
  const argsOf = async (systemPrompt?: string): Promise<string[]> => {
    let seen: string[] = [];
    await ompRun({
      prompt: "unused",
      model: "test/model",
      cwd: process.cwd(),
      profile: fakeProfile,
      systemPrompt,
      spawnImpl: ((_command: string, args: string[]) => {
        seen = args;
        return spawn(
          process.execPath,
          ["-e", `process.stdout.write(${JSON.stringify(terminal)})`],
          {
            stdio: ["pipe", "pipe", "pipe"],
          },
        );
      }) as never,
    });
    return seen;
  };
  assert.ok(!(await argsOf()).includes("--append-system-prompt"));
  const args = await argsOf("# Loaded skill");
  assert.equal(args[args.indexOf("--append-system-prompt") + 1], "# Loaded skill");
});

test("OMP readiness timeout refuses with its truncated completion state", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "vloop-omp-timeout-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await assert.rejects(
    preflightOmpModel("local/model", {
      modelsPath: join(dir, "models.yml"),
      runner: async () => ({
        conclusion: { status: "truncated", stopReason: "harness_timeout", finalText: "" },
      }),
    }),
    (error: Error & { code?: string }) =>
      error.code === "MODEL_NOT_READY" &&
      error.message.includes("status truncated") &&
      error.message.includes("stopReason harness_timeout"),
  );
});

test("OMP readiness process failure refuses rather than allowing samples", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "vloop-omp-process-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await assert.rejects(
    preflightOmpModel("local/model", {
      modelsPath: join(dir, "models.yml"),
      runner: async () => {
        throw new Error("OMP executable unavailable");
      },
    }),
    (error: Error & { code?: string }) =>
      error.code === "MODEL_NOT_READY" &&
      error.message.includes("status error") &&
      error.message.includes("stopReason process_error"),
  );
});
