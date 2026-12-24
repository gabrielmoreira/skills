import test, { after } from "node:test";
import assert from "node:assert/strict";
import { access, mkdtemp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { tmpdir } from "node:os";
import {
  buildPlan,
  compareRun,
  evaluateTargets,
  materializeArm,
  prepareWorkspace,
  runPairedBaseline,
  type RunRequest,
} from "./paired-baseline.ts";
import {
  buildOmpProfile,
  removeOmpProfile,
  renderResult,
  type Conclusion,
  type Run,
  type Sample,
  type Scenario,
  type Target,
} from "../shared/index.ts";

const scenario = (id: string, target: Scenario["target"]): Scenario => ({
  id,
  target,
  task: `do ${id}`,
  criteria: { must: ["answers the question"], mustNot: ["invents a defect"] },
  partition: "development",
});

const concluded: Conclusion = { status: "concluded", stopReason: "stop", finalText: "Done." };

const isolatedConfig = await mkdtemp(join(tmpdir(), "vloop-unit-config-"));
const modelsPath = join(isolatedConfig, "models.yml");
await writeFile(
  modelsPath,
  "providers:\n  test:\n    baseUrl: http://host.test/v1\n  splash-mac:\n    baseUrl: http://host.test/v1\n",
);
const preflight = {
  modelsPath,
  runner: async () => ({ conclusion: concluded }),
};
after(() => rm(isolatedConfig, { recursive: true, force: true }));

test("prepareWorkspace: fixtures/<scenario id> is used without a declared fixture", async () => {
  const root = await mkdtemp(join(tmpdir(), "vloop-fixture-"));
  await mkdir(join(root, "demo", "evals", "fixtures", "s1", "src"), { recursive: true });
  await writeFile(join(root, "demo", "evals", "fixtures", "s1", "src", "pay.js"), "export {};\n");
  const base = join(root, "work");
  const options = { root, skill: "demo", base };
  const withFixture = await prepareWorkspace(scenario("s1", { kind: "skill" }), {
    ...options,
    id: "a",
  });
  assert.equal(await readFile(join(withFixture, "src", "pay.js"), "utf8"), "export {};\n");
  const without = await prepareWorkspace(scenario("s2", { kind: "skill" }), {
    ...options,
    id: "b",
  });
  await assert.rejects(readFile(join(without, "src", "pay.js"), "utf8"), "no fixture, seed only");
  await assert.rejects(
    prepareWorkspace(
      { ...scenario("s3", { kind: "skill" }), fixture: "missing" },
      {
        ...options,
        id: "c",
      },
    ),
    /fixture not found/,
  );
});

const sample = (over: Partial<Sample> & Pick<Sample, "id" | "arm" | "status">): Sample => ({
  scenario: "s1",
  target: "skill:demo",
  durationMs: 10,
  stopReason: "stop",
  answerRef: "sha256:x",
  attempts: [],
  failures: [],
  verifier: null,
  quality: null,
  ...over,
});

const quality = (decided: number, met: number) => ({
  decided,
  met,
  unknown: [],
  score: met / decided,
});

test("buildPlan pairs every target with only its own scenarios, sampled evenly", () => {
  const targets: Target[] = [
    { kind: "skill", skill: "demo" },
    { kind: "rule", skill: "demo", path: "rules/one.md" },
  ];
  const scenarios = [
    scenario("skill-a", { kind: "skill" }),
    scenario("rule-one", { kind: "rule", path: "rules/one.md" }),
    scenario("rule-two", { kind: "rule", path: "rules/two.md" }),
  ];
  const plan = buildPlan(targets, scenarios, 2);
  assert.deepEqual(
    plan.map((item) => `${item.targetKey}/${item.scenario.id}#${item.sampleIndex}`),
    [
      "skill:demo/skill-a#0",
      "skill:demo/skill-a#1",
      "rule:demo/rules/one.md/rule-one#0",
      "rule:demo/rules/one.md/rule-one#1",
    ],
  );
});

test("materializeArm: none gives no skill directory, a ref never touches the tree", async () => {
  const control = await materializeArm("baseline", "none", [{ kind: "skill", skill: "demo" }]);
  assert.equal(control.dir, null);
  assert.deepEqual(control.hashes, {});

  const calls: string[][] = [];
  const arm = await materializeArm("baseline", "HEAD", [{ kind: "skill", skill: "demo" }], {
    root: "skills",
    deps: {
      materialize: async (ref, prefix, destination) => {
        calls.push([ref, prefix]);
        await writeFile(join(destination, "SKILL.md"), "# demo\n");
        return [`${prefix}/SKILL.md`];
      },
    },
  });
  assert.deepEqual(calls, [["HEAD", "skills/demo"]]);
  assert.ok(arm.dir);
  assert.equal(Object.keys(arm.hashes).length, 1, "every materialized file is hashed");
});

test("materializeArm: the working tree arm copies the files as they are now", async () => {
  const root = await mkdtemp(join(tmpdir(), "vloop-root-"));
  await mkdir(join(root, "demo"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# uncommitted\n");

  const arm = await materializeArm("candidate", "worktree", [{ kind: "skill", skill: "demo" }], {
    root,
  });
  assert.ok(arm.dir);
  assert.equal(await readFile(join(arm.dir, "demo", "SKILL.md"), "utf8"), "# uncommitted\n");
  assert.deepEqual(Object.keys(arm.hashes), ["demo/SKILL.md"]);
});

test("runPairedBaseline: characterization pairs no skill with a skill without changing the task", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-control-symmetry-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demo", "evals", "fixtures", "s1"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill\n");
  await writeFile(join(root, "demo", "evals", "fixtures", "s1", "input.txt"), "same input\n");
  const requests: RunRequest[] = [];
  const inputs: string[] = [];
  const run = await runPairedBaseline(
    {
      root,
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      samples: 2,
      model: "splash-mac/incoai/Qwen3.8-27B-Splash",
      timeoutSeconds: 300,
      baselineRef: "none",
      candidateRef: "worktree",
      judge: { host: "127.0.0.1:11435", model: "winnow:e4b" },
    },
    {
      preflight,
      runner: async (request) => {
        requests.push(request);
        inputs.push(await readFile(join(request.cwd, "input.txt"), "utf8"));
        return { conclusion: concluded, stream: "{}" };
      },
      judge: async () => ({
        qualityScore: 1,
        criteriaResults: [],
        decided: 2,
        met: 2,
        unknown: [],
      }),
    },
  );

  assert.equal(requests.length, 4, "two samples per arm");
  const baseline = requests.filter((request) => request.arm === "baseline");
  const candidate = requests.filter((request) => request.arm === "candidate");
  assert.equal(baseline.length, 2);
  assert.equal(candidate.length, 2);
  for (const [index, request] of baseline.entries()) {
    const other = candidate[index]!;
    assert.equal(request.prompt, other.prompt);
    assert.equal(request.model, other.model);
    assert.equal(request.maxTimeSec, other.maxTimeSec);
    assert.equal(request.thinking, other.thinking);
  }
  assert.deepEqual(inputs, ["same input\n", "same input\n", "same input\n", "same input\n"]);
  assert.ok(run.provenance);
  const arms = run.provenance.arms as Record<string, { hashes: Record<string, string> }>;
  assert.deepEqual(arms.baseline!.hashes, {});
  assert.ok(arms.candidate!.hashes["demo/SKILL.md"]);
  assert.equal(run.command, "compare");
  assert.equal(run.samples.length, 4);
  const judge = { host: "127.0.0.1:11435", model: "winnow:e4b" };
  assert.deepEqual(run.judge, judge, "the configured judge, not the default");
  assert.deepEqual(compareRun(run).judge, judge, "the comparison carries the same judge");
  assert.equal(compareRun(run).decisive, false, "an unvalidated judge model may not decide");
  // jev-latest is the default judge, not a validated one: its 2026-10-02 pair screen did not pass.
  const registered = { ...run, judge: { host: "openrouter.ai", model: "jev-latest" } };
  assert.equal(compareRun(registered).decisive, false, "being the default does not validate");
});

test("runPairedBaseline: preload hands each skill arm its own text and the control arm nothing", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-preload-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demo", "rules"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "---\nname: demo\n---\n# Demo router\n");
  await writeFile(join(root, "demo", "rules", "one.md"), "# Rule one body\n");
  const target: Target = { kind: "rule", skill: "demo", path: "rules/one.md" };
  const run = async (preload: "off" | "skill" | "target") => {
    const requests: RunRequest[] = [];
    const result = await runPairedBaseline(
      {
        root,
        targets: [target],
        scenarios: [scenario("s1", { kind: "rule", path: "rules/one.md" })],
        samples: 1,
        model: "splash-mac/incoai/Qwen3.8-27B-Splash",
        baselineRef: "none",
        candidateRef: "worktree",
        preload,
      },
      {
        preflight,
        runner: async (request) => {
          requests.push(request);
          return { conclusion: concluded, stream: "{}" };
        },
        judge: async () => ({
          qualityScore: 1,
          criteriaResults: [],
          decided: 1,
          met: 1,
          unknown: [],
        }),
      },
    );
    const of = (arm: string) => requests.find((request) => request.arm === arm)!.systemPrompt;
    return { baseline: of("baseline"), candidate: of("candidate"), result };
  };

  const off = await run("off");
  assert.equal(off.baseline, undefined);
  assert.equal(off.candidate, undefined, "off keeps today's discover-only behaviour");

  const skill = await run("skill");
  assert.equal(skill.baseline, undefined, "the control arm is never handed skill text");
  assert.ok(skill.candidate?.includes("# Demo router"), "the arm's own SKILL.md is loaded");
  assert.ok(!skill.candidate?.includes("Rule one body"), "skill mode does not load the rule");

  const full = await run("target");
  assert.equal(full.baseline, undefined);
  assert.ok(full.candidate?.includes("# Demo router"));
  assert.ok(full.candidate?.includes("# Rule one body"), "target mode adds the scenario's rule");
  const execution = full.result.provenance?.execution as { preload?: string } | undefined;
  assert.equal(execution?.preload, "target", "the run records what was loaded");
});

test("evaluateTargets: a different preload is a different input to the cache", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-preload-cache-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demo"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill\n");
  let generated = 0;
  const deps = {
    preflight,
    judge: async () => ({ qualityScore: 1, criteriaResults: [], decided: 1, met: 1, unknown: [] }),
    runner: async () => {
      generated++;
      return { conclusion: concluded, stream: "{}" };
    },
  };
  const options = (preload: "off" | "skill") => ({
    root,
    targets: [{ kind: "skill", skill: "demo" }] as Target[],
    scenarios: [scenario("s1", { kind: "skill" })],
    model: "splash-mac/incoai/Qwen3.8-27B-Splash",
    armRef: "worktree" as const,
    cacheDir: join(root, "cache"),
    preload,
  });
  await evaluateTargets(options("off"), deps);
  await evaluateTargets(options("skill"), deps);
  assert.equal(generated, 2, "a loaded skill is not the same run as a discoverable one");
  await evaluateTargets(options("skill"), deps);
  assert.equal(generated, 2, "the same preload is still reused");
});

test("runPairedBaseline: no sample can see another sample's workspace", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-workspace-isolation-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demo"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill\n");
  const workspaces: string[] = [];
  const siblings: string[][] = [];
  await runPairedBaseline(
    {
      root,
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      samples: 2,
      model: "splash-mac/incoai/Qwen3.8-27B-Splash",
      baselineRef: "none",
      candidateRef: "worktree",
    },
    {
      preflight,
      runner: async (request) => {
        workspaces.push(request.cwd);
        // A sample writes its answer where the next one could copy it.
        await writeFile(join(request.cwd, "answer.ts"), "export const answer = 1;\n");
        const entries = await readdir(dirname(request.cwd));
        siblings.push(entries.filter((entry) => entry !== basename(request.cwd)));
        return { conclusion: concluded, stream: "{}" };
      },
      judge: async () => ({
        qualityScore: 1,
        criteriaResults: [],
        decided: 1,
        met: 1,
        unknown: [],
      }),
    },
  );

  assert.equal(workspaces.length, 4);
  assert.deepEqual(siblings, [[], [], [], []], "an earlier sample's workspace was still readable");
  for (const workspace of workspaces) {
    await assert.rejects(access(workspace), "a finished workspace outlived its sample");
  }
});

test("runPairedBaseline: an arm's skill copy does not exist while the other arm runs", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-arm-visibility-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demo"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill\n");
  const armCopies = async () =>
    (await readdir(tmpdir())).filter((entry) => /^vloop-(baseline|candidate)-/.test(entry));
  const before = new Set(await armCopies());
  const visible: Record<string, string[]> = { baseline: [], candidate: [] };
  await runPairedBaseline(
    {
      root,
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      samples: 1,
      model: "splash-mac/incoai/Qwen3.8-27B-Splash",
      baselineRef: "worktree",
      candidateRef: "worktree",
    },
    {
      preflight,
      runner: async (request) => {
        const fresh = (await armCopies()).filter((entry) => !before.has(entry));
        visible[request.arm]!.push(...fresh.map((entry) => entry.split("-")[1]!));
        return { conclusion: concluded, stream: "{}" };
      },
      judge: async () => ({
        qualityScore: 1,
        criteriaResults: [],
        decided: 1,
        met: 1,
        unknown: [],
      }),
    },
  );

  assert.deepEqual(visible, { baseline: ["baseline"], candidate: ["candidate"] });
  assert.deepEqual(
    (await armCopies()).filter((entry) => !before.has(entry)),
    [],
    "an arm copy outlived the run",
  );
});

test("evaluateTargets: concurrent samples never share a task and results keep plan order", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-concurrency-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demo"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill\n");
  const options = (concurrency: number) => ({
    root,
    targets: [{ kind: "skill", skill: "demo" }] as Target[],
    scenarios: [scenario("s1", { kind: "skill" }), scenario("s2", { kind: "skill" })],
    samples: 2,
    model: "splash-mac/incoai/Qwen3.8-27B-Splash",
    armRef: "none" as const,
    concurrency,
  });
  const judge = async () => ({
    qualityScore: 1,
    criteriaResults: [],
    decided: 1,
    met: 1,
    unknown: [],
  });
  const running: string[] = [];
  let most = 0;
  const overlaps: string[][] = [];
  // Each sample waits for a partner, so passing proves two really ran together.
  // A serial harness never sends the partner and this test times out instead.
  let waiting: (() => void) | null = null;
  const parallel = await evaluateTargets(options(2), {
    preflight,
    judge,
    runner: async (request) => {
      running.push(request.prompt);
      most = Math.max(most, running.length);
      overlaps.push([...running]);
      if (waiting) {
        waiting();
        waiting = null;
      } else {
        await new Promise<void>((resolve) => (waiting = resolve));
      }
      running.splice(running.indexOf(request.prompt), 1);
      return { conclusion: concluded, stream: "{}" };
    },
  });
  const serial = await evaluateTargets(options(1), {
    preflight,
    judge,
    runner: async () => ({ conclusion: concluded, stream: "{}" }),
  });

  assert.equal(most, 2, "two samples run at once");
  for (const tasks of overlaps) {
    // Two samples of one task running together could copy each other's answer.
    assert.equal(new Set(tasks).size, tasks.length, `same task in flight twice: ${tasks}`);
  }
  assert.deepEqual(
    parallel.samples.map((sample) => sample.id),
    serial.samples.map((sample) => sample.id),
  );
});

test("evaluateTargets: an identical run is reused from the cache unless forced, and says so", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-cache-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demo"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill\n");
  const cacheDir = join(root, "cache");
  const options = (overrides: Record<string, unknown> = {}) => ({
    root,
    targets: [{ kind: "skill", skill: "demo" }] as Target[],
    scenarios: [scenario("s1", { kind: "skill" })],
    samples: 2,
    model: "splash-mac/incoai/Qwen3.8-27B-Splash",
    armRef: "worktree" as const,
    cacheDir,
    ...overrides,
  });
  let generated = 0;
  const deps = {
    preflight,
    judge: async () => ({ qualityScore: 1, criteriaResults: [], decided: 1, met: 1, unknown: [] }),
    runner: async () => {
      generated++;
      return { conclusion: { ...concluded, finalText: `answer ${generated}` }, stream: "{}" };
    },
  };
  const hits = (run: Run) => run.samples.map((sample) => sample.cache?.hit);

  const first = await evaluateTargets(options(), deps);
  assert.equal(generated, 2, "two samples are two generations, never one reused");
  assert.deepEqual(hits(first), [false, false]);

  const again = await evaluateTargets(options(), deps);
  assert.equal(generated, 2, "the same input is not generated again");
  assert.deepEqual(hits(again), [true, true]);
  assert.deepEqual(
    again.samples.map((sample) => sample.answerRef),
    first.samples.map((sample) => sample.answerRef),
    "a reused sample carries the original answer",
  );

  const forced = await evaluateTargets(options({ force: true }), deps);
  assert.equal(generated, 4, "--force generates again");
  assert.deepEqual(hits(forced), [false, false]);

  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill, edited\n");
  const edited = await evaluateTargets(options(), deps);
  assert.equal(generated, 6, "a changed skill is a different context");
  assert.deepEqual(hits(edited), [false, false]);

  await evaluateTargets(options({ model: "splash-mac/other-model" }), deps);
  assert.equal(generated, 8, "a different model is a different input");

  const reworded = { ...scenario("s1", { kind: "skill" }), task: "A different prompt." };
  const prompted = await evaluateTargets(options({ scenarios: [reworded] }), deps);
  assert.equal(generated, 10, "a different prompt is a different input");
  assert.deepEqual(hits(prompted), [false, false]);

  const concurrent = await evaluateTargets(options({ concurrency: 2 }), deps);
  assert.equal(generated, 12, "co-running samples are a different execution from serial ones");
  const execution = concurrent.provenance?.execution;
  assert.ok(execution && typeof execution === "object" && "concurrency" in execution);
  assert.equal(execution.concurrency, 2, "the run records the concurrency it executed under");

  for (const name of await readdir(cacheDir)) await writeFile(join(cacheDir, name), "{trunc");
  const recovered = await evaluateTargets(options(), deps);
  assert.equal(generated, 14, "a truncated cache file is a miss, not a crash");
  assert.deepEqual(hits(recovered), [false, false]);
  assert.deepEqual(
    hits(await evaluateTargets(options(), deps)),
    [true, true],
    "and it is rewritten whole",
  );
});

test("control profile characterization excludes skills while preserving execution settings", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "vloop-profile-control-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, ".omp", "agent"), { recursive: true });
  await writeFile(join(root, ".omp", "agent", "agent.db"), "");
  await mkdir(join(root, "demo"), { recursive: true });
  await writeFile(join(root, "demo", "SKILL.md"), "# Demo skill\n");
  const control = await materializeArm("baseline", "none", [{ kind: "skill", skill: "demo" }], {
    root,
  });
  const candidate = await materializeArm(
    "candidate",
    "worktree",
    [{ kind: "skill", skill: "demo" }],
    { root },
  );
  t.after(() => rm(candidate.dir!, { recursive: true, force: true }));
  const settings = { model: "test/model", thinking: "off" as const, home: root };
  const baselineProfile = await buildOmpProfile({
    ...settings,
    name: "vloop-control",
    skillDirectories: control.dir ? [control.dir] : [],
  });
  const candidateProfile = await buildOmpProfile({
    ...settings,
    name: "vloop-candidate",
    skillDirectories: [candidate.dir!],
  });
  t.after(() => Promise.all([baselineProfile, candidateProfile].map(removeOmpProfile)));
  const runtime = globalThis as typeof globalThis & {
    Bun: { YAML: { parse(text: string): unknown } };
  };
  const baselineConfig = runtime.Bun.YAML.parse(
    await readFile(join(baselineProfile.dir, "agent", "config.yml"), "utf8"),
  ) as Record<string, unknown> & { skills: Record<string, unknown> };
  const candidateConfig = runtime.Bun.YAML.parse(
    await readFile(join(candidateProfile.dir, "agent", "config.yml"), "utf8"),
  ) as typeof baselineConfig;
  assert.equal(baselineConfig.skills.enabled, false);
  assert.deepEqual(baselineConfig.skills.customDirectories, []);
  assert.equal(candidateConfig.skills.enabled, true);
  assert.deepEqual(candidateConfig.skills.customDirectories, [candidate.dir]);
  for (const config of [baselineConfig, candidateConfig]) {
    assert.ok(
      Array.isArray(config.disabledExtensions),
      "hermetic profiles must disable context-file injection",
    );
    for (const level of ["user", "project"]) {
      for (const filename of ["AGENTS.md", "CLAUDE.md", "GEMINI.md", "copilot-instructions.md"]) {
        assert.ok(
          config.disabledExtensions.includes(`context-file:${level}:${filename}`),
          `${level} ${filename} must not steer an evaluation`,
        );
      }
    }
    for (const [source, enabled] of Object.entries(config.skills)) {
      if (source.startsWith("enable") && source !== "enabled") assert.equal(enabled, false, source);
    }
    // Pilot-01 (2026-10-03): 7 of 12 samples hit HTTP 402 from find's paid backend,
    // so the agent's toolset depended on an account balance.
    assert.deepEqual(config.find, { enabled: "off" }, "find must not depend on a paid backend");
  }
  const baselineSettings = Object.fromEntries(
    Object.entries(baselineConfig).filter(([key]) => key !== "skills"),
  );
  const candidateSettings = Object.fromEntries(
    Object.entries(candidateConfig).filter(([key]) => key !== "skills"),
  );
  assert.deepEqual(baselineSettings, candidateSettings);
});

test("evaluateTargets: a sample that did not conclude is never judged", async () => {
  let judgeCalls = 0;
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      samples: 1,
      model: "splash-mac/incoai/Qwen3.8-27B-Splash",
      armRef: "none",
    },
    {
      preflight,
      runner: async () => ({
        conclusion: { status: "truncated", stopReason: "aborted", finalText: "" },
      }),
      judge: async () => {
        judgeCalls += 1;
        return { qualityScore: 1, criteriaResults: [], decided: 1, met: 1, unknown: [] };
      },
    },
  );
  assert.equal(judgeCalls, 0);
  assert.equal(run.samples[0]!.status, "truncated");
  assert.equal(run.samples[0]!.quality, null);
});

test("evaluateTargets: a terminal OMP error is a transport failure, kept, never retried or judged", async () => {
  const { conclusionState } = await import("../shared/omp.ts");
  const artifactsDir = await mkdtemp(join(tmpdir(), "vloop-terminal-error-"));
  const message = "The socket connection was closed unexpectedly.";
  // Envelope captured from the 2026-10-01 harvest run.
  const stream = JSON.stringify({
    type: "agent_end",
    isTerminal: true,
    messages: [{ role: "assistant", stopReason: "error", errorMessage: message, content: [] }],
  });
  let calls = 0;
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("socket-failure", { kind: "skill" })],
      samples: 1,
      model: "test/model",
      armRef: "none",
      artifactsDir,
    },
    {
      preflight,
      runner: async () => {
        calls++;
        return { conclusion: conclusionState(stream), stream };
      },
      judge: async () => {
        throw new Error("An errored run must never be judged");
      },
    },
  );
  const sample = run.samples[0]!;
  assert.equal(sample.status, "error");
  assert.equal(sample.stopReason, "error");
  assert.equal(sample.quality, null);
  assert.equal(calls, 1);
  assert.equal(sample.attempts[0]!.status, "failed");
  assert.equal(sample.failures[0]!.message, message);
  assert.equal(sample.failures[0]!.retryable, false);
  assert.equal(sample.failures[0]!.kind, "transport");
  assert.equal(sample.infrastructure, true);
  assert.deepEqual(run.failures, sample.failures);
  assert.equal(
    await readFile(sample.transcriptPath!.replace(".final.txt", ".stream.jsonl"), "utf8"),
    stream,
  );
});

test("evaluateTargets: a terminal OMP error that is not a dropped connection is not called transport", async () => {
  const { conclusionState } = await import("../shared/omp.ts");
  const message = "400 Bad Request: context length exceeded";
  const stream = JSON.stringify({
    type: "agent_end",
    isTerminal: true,
    messages: [{ role: "assistant", stopReason: "error", errorMessage: message, content: [] }],
  });
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("provider-refusal", { kind: "skill" })],
      samples: 1,
      model: "test/model",
      armRef: "none",
    },
    {
      preflight,
      runner: async () => ({ conclusion: conclusionState(stream), stream }),
      judge: async () => {
        throw new Error("An errored run must never be judged");
      },
    },
  );
  const failure = run.samples[0]!.failures[0]!;
  assert.equal(run.samples[0]!.status, "error");
  assert.equal(failure.kind, "unknown");
  assert.equal(failure.message, message);
  assert.equal(failure.retryable, false);
});

test("evaluateTargets: an unexpected failure is a failure, never a low score", async () => {
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      samples: 1,
      model: "splash-mac/incoai/Qwen3.8-27B-Splash",
      armRef: "none",
    },
    {
      preflight,
      runner: async () => {
        const error = new Error("connection reset") as Error & { kind: "transport" };
        error.kind = "transport";
        throw error;
      },
      judge: async () => ({
        qualityScore: 0,
        criteriaResults: [],
        decided: 1,
        met: 0,
        unknown: [],
      }),
      sleep: async () => {},
    },
  );
  assert.equal(run.samples[0]!.status, "error");
  assert.equal(run.samples[0]!.quality, null, "an error sample has no quality at all");
  assert.equal(run.failures.at(-1)?.kind, "transport");
  assert.ok(run.failures.length >= 2, "every retry attempt is reported");
});

test("compareRun: completion and quality stay separate", () => {
  const run: Run = {
    ranAt: "2026-09-20T00:00:00.000Z",
    command: "compare",
    model: "splash-mac/incoai/Qwen3.8-27B-Splash",
    targets: ["skill:demo"],
    judge: { host: "judge.test", model: "j" },
    samples: [
      sample({ id: "b0", arm: "baseline", status: "concluded", quality: quality(2, 2) }),
      sample({ id: "b1", arm: "baseline", status: "concluded", quality: quality(2, 2) }),
      sample({ id: "b2", arm: "baseline", status: "concluded", quality: quality(2, 0) }),
      sample({ id: "b3", arm: "baseline", status: "concluded", quality: quality(2, 0) }),
      sample({ id: "c0", arm: "candidate", status: "concluded", quality: quality(2, 2) }),
      sample({ id: "c1", arm: "candidate", status: "concluded", quality: quality(2, 2) }),
      sample({ id: "c2", arm: "candidate", status: "concluded", quality: quality(2, 2) }),
      sample({
        id: "c3",
        arm: "candidate",
        status: "truncated",
        stopReason: "aborted",
        answerRef: null,
      }),
    ],
    failures: [],
    provenance: {
      arms: { baseline: { ref: "HEAD", hashes: {} }, candidate: { ref: "worktree", hashes: {} } },
    },
  };

  const comparison = compareRun(run);
  assert.equal(comparison.completionDelta.baseline.concluded, 4);
  assert.equal(comparison.completionDelta.candidate.concluded, 3);
  assert.equal(comparison.completionDelta.candidate.truncated, 1);
  assert.equal(comparison.completionDelta.delta, -0.25);

  // The truncated candidate sample leaves the quality denominator untouched.
  assert.equal(comparison.qualityDelta.baseline.decided, 8);
  assert.equal(comparison.qualityDelta.baseline.met, 4);
  assert.equal(comparison.qualityDelta.candidate.decided, 6);
  assert.equal(comparison.qualityDelta.candidate.met, 6);
  assert.equal(comparison.qualityDelta.delta, 0.5);

  assert.equal(comparison.baseline.ref, "HEAD");
  assert.equal(comparison.candidate.ref, "worktree");
  assert.equal(comparison.scope, "configuration-local", "one model screens, it does not prove");
});

test("compareRun: a weak completed answer moves quality and leaves completion alone", () => {
  const base: Run = {
    ranAt: "2026-09-20T00:00:00.000Z",
    command: "compare",
    model: "m",
    targets: ["skill:demo"],
    judge: { host: "judge.test", model: "j" },
    samples: [
      sample({ id: "b0", arm: "baseline", status: "concluded", quality: quality(2, 2) }),
      sample({ id: "c0", arm: "candidate", status: "concluded", quality: quality(2, 0) }),
    ],
    failures: [],
  };
  const comparison = compareRun(base);
  assert.equal(comparison.completionDelta.delta, 0);
  assert.equal(comparison.qualityDelta.delta, -1);
});

test("compareRun: nothing decided yields no quality delta rather than a zero", () => {
  const empty: Run = {
    ranAt: "2026-09-20T00:00:00.000Z",
    command: "compare",
    model: "m",
    targets: ["skill:demo"],
    judge: { host: "judge.test", model: "j" },
    samples: [
      sample({ id: "b0", arm: "baseline", status: "truncated", answerRef: null }),
      sample({ id: "c0", arm: "candidate", status: "truncated", answerRef: null }),
    ],
    failures: [],
  };
  assert.equal(compareRun(empty).qualityDelta.delta, null);
});

test("evaluateTargets: transcripts are keyed by arm, scenario, and sample", async () => {
  const artifacts = await mkdtemp(join(tmpdir(), "vloop-artifacts-"));
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      samples: 2,
      model: "splash-mac/incoai/Qwen3.8-27B-Splash",
      armRef: "none",
      artifactsDir: artifacts,
    },
    {
      preflight,
      runner: async () => ({ conclusion: concluded, stream: "stream" }),
      judge: async () => ({
        qualityScore: 1,
        criteriaResults: [],
        decided: 2,
        met: 2,
        unknown: [],
      }),
    },
  );
  const paths = run.samples.map((sample) => sample.transcriptPath);
  assert.equal(paths.length, 2);
  assert.equal(new Set(paths).size, 2, "no two samples share a transcript file");
  for (const path of paths) {
    assert.ok(path, "a sample always names its transcript");
    assert.ok(path!.startsWith(artifacts), "transcripts live in the artifacts dir");
    assert.equal(await readFile(path!, "utf8"), "Done.");
  }
});

test("buildPlan keeps same-id scenarios attached to their owning skill", () => {
  const targets: Target[] = [
    { kind: "skill", skill: "alpha" },
    { kind: "skill", skill: "beta" },
  ];
  const plan = buildPlan(
    targets,
    [
      scenario("shared-id", { kind: "skill", skill: "alpha" }),
      scenario("shared-id", { kind: "skill", skill: "beta" }),
    ],
    1,
  );
  assert.deepEqual(
    plan.map((item) => [item.target.skill, item.scenario.target.skill]),
    [
      ["alpha", "alpha"],
      ["beta", "beta"],
    ],
  );
});

test("runPairedBaseline measures the supplied candidate snapshot", async () => {
  const run = await runPairedBaseline(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      model: "test/model",
      baselineRef: "none",
      candidateRef: "none",
      preparedArm: {
        name: "candidate",
        ref: "worktree",
        dir: null,
        hashes: { "demo/SKILL.md": "changed" },
      },
    },
    {
      preflight,
      runner: async () => ({ conclusion: concluded }),
      judge: async () => ({
        qualityScore: 1,
        criteriaResults: [],
        decided: 1,
        met: 1,
        unknown: [],
      }),
    },
  );
  assert.deepEqual(compareRun(run).candidate.hashes, { "demo/SKILL.md": "changed" });
});

test("repeated sample IDs never overwrite earlier transcript evidence", async () => {
  const artifactsDir = await mkdtemp(join(tmpdir(), "vloop-transcript-replay-"));
  const options = {
    targets: [{ kind: "skill" as const, skill: "demo" }],
    scenarios: [scenario("s1", { kind: "skill" })],
    model: "test/model",
    armRef: "none",
    artifactsDir,
  };
  const first = await evaluateTargets(options, {
    preflight,
    runner: async () => ({ conclusion: concluded, stream: "first stream" }),
    judge: async () => ({ qualityScore: 1, criteriaResults: [], decided: 1, met: 1, unknown: [] }),
  });
  await evaluateTargets(options, {
    preflight,
    runner: async () => ({
      conclusion: { ...concluded, finalText: "Different." },
      stream: "second stream",
    }),
    judge: async () => ({ qualityScore: 1, criteriaResults: [], decided: 1, met: 1, unknown: [] }),
  });
  assert.equal(await readFile(first.samples[0]!.transcriptPath!, "utf8"), "Done.");
});

test("OMP preflight refusal executes zero samples in evaluate and compare", async (t) => {
  const base = await mkdtemp(join(tmpdir(), "vloop-omp-refusal-"));
  t.after(() => rm(base, { recursive: true, force: true }));
  const modelsPath = join(base, "models.yml");
  const options = {
    targets: [{ kind: "skill" as const, skill: "demo" }],
    scenarios: [scenario("s1", { kind: "skill" })],
    model: "local/model",
    armRef: "none",
    baselineRef: "none",
    candidateRef: "none",
  };
  let samples = 0;
  for (const conclusion of [
    { status: "truncated", stopReason: "harness_timeout", finalText: "" },
    {
      status: "error",
      stopReason: "error",
      finalText: "",
      errorMessage: "The socket connection was closed unexpectedly.",
    },
    { status: "lost", stopReason: null, finalText: "" },
  ] satisfies Conclusion[]) {
    for (const execute of [evaluateTargets, runPairedBaseline]) {
      await assert.rejects(
        execute(options, {
          preflight: { modelsPath, runner: async () => ({ conclusion }) },
          runner: async () => {
            samples++;
            return { conclusion: concluded };
          },
        }),
        (error: Error & { code?: string }) => {
          assert.ok(error.message.includes(conclusion.status));
          if (conclusion.errorMessage) assert.ok(error.message.includes(conclusion.errorMessage));
          return error.code === "MODEL_NOT_READY";
        },
      );
    }
  }
  assert.equal(samples, 0);
});

test("concluded OMP preflight allows samples and probes only once per run", async () => {
  const options = {
    targets: [{ kind: "skill" as const, skill: "demo" }],
    scenarios: [scenario("s1", { kind: "skill" })],
    model: "test/model",
    armRef: "none",
    baselineRef: "none",
    candidateRef: "none",
  };
  for (const execute of [evaluateTargets, runPairedBaseline]) {
    let probes = 0;
    let samples = 0;
    const run = await execute(options, {
      preflight: {
        modelsPath,
        runner: async () => {
          probes++;
          return { conclusion: concluded };
        },
      },
      runner: async () => {
        assert.equal(probes, 1);
        samples++;
        return { conclusion: concluded };
      },
      judge: async () => ({
        qualityScore: 1,
        criteriaResults: [],
        decided: 1,
        met: 1,
        unknown: [],
      }),
    });
    assert.equal(probes, 1);
    assert.equal(samples, execute === evaluateTargets ? 1 : 2);
    assert.equal(run.preflight?.status, "ready");
    assert.equal(run.failures.length, 0);
  }
});

test("stalled timeout stays truncated and counted with suspected-stall diagnostics", async () => {
  let time = new Date("2026-10-01T00:00:00.000Z");
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      model: "test/model",
      armRef: "none",
      arm: "baseline",
    },
    {
      preflight,
      now: () => time,
      runner: async () => {
        time = new Date("2026-10-01T00:00:10.000Z");
        return {
          conclusion: { status: "truncated", stopReason: "harness_timeout", finalText: "" },
          timedOut: true,
          lastProgressAt: "2026-10-01T00:00:01.000Z",
          stream: '{"type":"agent_start"}\n',
        };
      },
      judge: async () => {
        throw new Error("A truncated sample must never be judged");
      },
    },
  );
  const stalled = run.samples[0]!;
  assert.equal(stalled.startedAt, "2026-10-01T00:00:00.000Z");
  assert.equal(stalled.endedAt, "2026-10-01T00:00:10.000Z");
  assert.equal(stalled.lastProgressAt, "2026-10-01T00:00:01.000Z");
  assert.equal(stalled.status, "truncated");
  assert.notEqual(stalled.infrastructure, true);
  assert.equal(stalled.suspectedStall, true);
  const comparison = compareRun({
    ...run,
    samples: [...run.samples, sample({ id: "c-ready", arm: "candidate", status: "concluded" })],
  });
  assert.equal(comparison.infrastructure?.baseline, 0);
  assert.equal(comparison.completionDelta.baseline.requested, 1);
  assert.equal(comparison.completionDelta.baseline.truncated, 1);
  assert.equal(comparison.completionDelta.delta, 1);
  assert.equal(comparison.suspectedStalls?.length, 1);
  const timestamps: string[] = [stalled.startedAt!, stalled.endedAt!, stalled.lastProgressAt!];
  for (const markdown of [
    renderResult("vloop/run", run, { command: "evaluate" }),
    renderResult("vloop/comparison", comparison, { command: "compare" }),
  ]) {
    assert.match(markdown, /suspected stalls \(counted as truncated\): 1/);
    for (const timestamp of timestamps) assert.ok(markdown.includes(timestamp));
  }
});

test("slow but progressing truncation remains a completion outcome", async () => {
  let time = new Date("2026-10-01T00:00:00.000Z");
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      model: "test/model",
      armRef: "none",
      arm: "candidate",
    },
    {
      preflight,
      now: () => time,
      runner: async () => {
        time = new Date("2026-10-01T00:00:10.000Z");
        return {
          conclusion: { status: "truncated", stopReason: "aborted", finalText: "" },
          lastProgressAt: "2026-10-01T00:00:09.000Z",
        };
      },
    },
  );
  assert.notEqual(run.samples[0]!.infrastructure, true);
  assert.notEqual(run.samples[0]!.suspectedStall, true);
  assert.equal(compareRun(run).completionDelta.candidate.requested, 1);
  assert.equal(compareRun(run).completionDelta.candidate.truncated, 1);
});

test("abort with exactly half final silence is suspected but remains counted", async () => {
  let time = new Date("2026-10-01T00:00:00.000Z");
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      model: "test/model",
      armRef: "none",
      arm: "baseline",
    },
    {
      preflight,
      now: () => time,
      runner: async () => {
        time = new Date("2026-10-01T00:00:10.000Z");
        return {
          conclusion: { status: "truncated", stopReason: "aborted", finalText: "" },
          lastProgressAt: "2026-10-01T00:00:05.000Z",
        };
      },
    },
  );
  assert.equal(run.samples[0]!.suspectedStall, true);
  assert.notEqual(run.samples[0]!.infrastructure, true);
  assert.equal(compareRun(run).completionDelta.baseline.truncated, 1);
});

test("transport attempt flags infrastructure even after a recovered conclusion", async () => {
  let calls = 0;
  let judged = 0;
  const run = await evaluateTargets(
    {
      targets: [{ kind: "skill", skill: "demo" }],
      scenarios: [scenario("s1", { kind: "skill" })],
      model: "test/model",
      armRef: "none",
    },
    {
      preflight,
      runner: async () => {
        if (calls++ === 0)
          throw Object.assign(new Error("connection reset"), { kind: "transport" });
        return { conclusion: concluded };
      },
      sleep: async () => {},
      judge: async () => {
        judged++;
        return { qualityScore: 1, criteriaResults: [], decided: 1, met: 1, unknown: [] };
      },
    },
  );
  assert.equal(run.samples[0]!.infrastructure, true);
  assert.equal(run.samples[0]!.quality, null);
  assert.equal(judged, 0);
});

test("infrastructure samples leave both comparison denominators and remain visible in reports", () => {
  const run: Run = {
    ranAt: "2026-10-01T00:00:00.000Z",
    command: "compare",
    model: "test/model",
    targets: ["skill:demo"],
    judge: { host: "judge.test", model: "j" },
    failures: [],
    samples: [
      sample({ id: "b0", arm: "baseline", status: "concluded", quality: quality(2, 2) }),
      sample({
        id: "b1",
        arm: "baseline",
        status: "truncated",
        infrastructure: true,
        infrastructureReason: "transport failure",
      }),
      sample({ id: "c0", arm: "candidate", status: "concluded", quality: quality(2, 0) }),
      sample({
        id: "c1",
        arm: "candidate",
        status: "concluded",
        quality: quality(2, 2),
        infrastructure: true,
        infrastructureReason: "transport failure",
      }),
    ],
  };
  const comparison = compareRun(run);
  assert.deepEqual(comparison.infrastructure, { baseline: 1, candidate: 1 });
  assert.deepEqual(comparison.byTarget[0]!.infrastructure, { baseline: 1, candidate: 1 });
  assert.equal(comparison.completionDelta.delta, 0);
  assert.equal(comparison.qualityDelta.candidate.decided, 2);
  assert.equal(comparison.qualityDelta.delta, -1);
  for (const markdown of [
    renderResult("vloop/run", run, { command: "evaluate" }),
    renderResult("vloop/comparison", comparison, { command: "compare" }),
  ]) {
    assert.match(markdown, /infrastructure interruptions: baseline 1, candidate 1 \(excluded\)/);
  }
});
