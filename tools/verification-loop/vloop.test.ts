/**
 * The public CLI: parsing, routing, and the commands that can run without a
 * model or git.
 *
 * lint, verify, standardize, and report are tested end to end against a
 * throwaway skills root. evaluate and compare are tested at their
 * refusal boundary: no scenario matched is an exit-2 before any model call or
 * git ref is touched, which is the behavior that keeps those commands safe to
 * invoke by accident.
 */
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parseArgs, runCli, type CliOptions } from "./vloop.ts";

const optionsOf = (argv: string[]): CliOptions => {
  const parsed = parseArgs(argv);
  assert.ok(parsed.ok, `should parse: ${argv.join(" ")}`);
  return parsed.options;
};

test("parseArgs maps every command with its defaults", () => {
  for (const command of [
    "lint",
    "verify",
    "standardize",
    "evaluate",
    "judge",
    "compare",
    "report",
  ]) {
    const options = optionsOf([command]);
    assert.equal(options.command, command);
    assert.deepEqual(options.selectors, ["all"]);
    assert.equal(options.root, "skills");
    assert.equal(options.out, null);
    assert.equal(options.model, null);
    assert.equal(options.samples, 1);
    assert.equal(options.timeoutSeconds, 600);
    assert.equal(options.baselineRef, "HEAD");
    assert.equal(options.candidateRef, "worktree");
    assert.equal(options.write, false);
    assert.equal(options.file, null);
    assert.equal(options.metrics, ".local/verification-loop/metrics");
  }
});

test("parseArgs reads selectors, flags, and numerics", () => {
  const lint = optionsOf(["lint", "alpha", "rule:alpha/beta", "--samples", "2", "--timeout", "30"]);
  assert.deepEqual(lint.selectors, ["alpha", "rule:alpha/beta"]);
  assert.equal(lint.samples, 2);
  assert.equal(lint.timeoutSeconds, 30);
  assert.equal(optionsOf(["standardize", "x", "--write"]).write, true);
  assert.equal(optionsOf(["judge", "--file", "run.json"]).file, "run.json");
  const compare = optionsOf([
    "compare",
    "x",
    "--baseline-ref",
    "abc123",
    "--candidate-ref",
    "worktree",
  ]);
  assert.equal(compare.baselineRef, "abc123");
  assert.equal(compare.candidateRef, "worktree");
  assert.equal(optionsOf(["report", "--metrics", "some/dir"]).metrics, "some/dir");
  assert.equal(optionsOf(["evaluate", "x", "--model", "m"]).model, "m");
  assert.equal(optionsOf(["evaluate", "x", "--scenario", "s1"]).scenario, "s1");
  assert.equal(optionsOf(["compare", "x", "--thinking", "off"]).thinking, "off");
  assert.equal(optionsOf(["evaluate", "x", "--resolve-only"]).resolveOnly, true);
  assert.equal(optionsOf(["evaluate", "x"]).resolveOnly, false);
  const local = "http://127.0.0.1:11435/v1/systemone";
  assert.equal(optionsOf(["judge", "--judge-endpoint", local]).judgeEndpoint, local);
  assert.equal(optionsOf(["judge", "--judge-model", "winnow:e4b"]).judgeModel, "winnow:e4b");
  assert.equal(optionsOf(["compare", "x"]).preload, "off");
  assert.equal(optionsOf(["compare", "x", "--preload", "target"]).preload, "target");
});

test("parseArgs refuses the unknown and the malformed", () => {
  const cases: Array<[string[], string]> = [
    [[], "no command given"],
    [["lint", "--nope"], "unknown option: --nope"],
    [["lint", "--samples"], "--samples needs a value"],
    [["lint", "--samples", "-2"], "--samples needs a value"],
    [["lint", "--samples", "0"], "--samples needs a positive integer, got 0"],
    [["lint", "--samples", "x"], "--samples needs a positive integer, got x"],
    [["compare", "--preload", "all"], "--preload needs off, skill, or target"],
  ];
  for (const [argv, message] of cases) {
    const parsed = parseArgs(argv);
    assert.equal(parsed.ok, false, `${argv.join(" ")} should not parse`);
    if (!parsed.ok) assert.equal(parsed.message, message);
  }
});

test("runCli answers usage without touching anything", async () => {
  const noCommand = await runCli([]);
  assert.equal(noCommand.code, 2);
  assert.ok(noCommand.output.startsWith("Usage: vloop"), noCommand.output);
  const help = await runCli(["--help"]);
  assert.equal(help.code, 0);
  assert.ok(help.output.includes("standardize") && help.output.includes("judge"), help.output);
  for (const flag of [
    "--judge-endpoint",
    "--judge-model",
    "--scenario",
    "--resolve-only",
    "--partition",
  ]) {
    assert.ok(help.output.includes(flag), flag);
  }
  const unknown = await runCli(["frobnicate"]);
  assert.equal(unknown.code, 2);
  assert.ok(unknown.output.includes("unknown command: frobnicate"), unknown.output);
  const badOption = await runCli(["lint", "--nope"]);
  assert.equal(badOption.code, 2);
  assert.ok(badOption.output.includes("unknown option: --nope"), badOption.output);
});

// Two skills: one clean, one that trips every static skill check. No eval
// directory in either, so every command that would load a bundle hits its
// documented refusal path instead of a model call.
async function fixture(): Promise<{ base: string; root: string }> {
  const base = await mkdtemp(join(tmpdir(), "vloop-test-"));
  const root = join(base, "skills");
  await mkdir(join(root, "demo", "rules"), { recursive: true });
  await mkdir(join(root, "flawed", "rules"), { recursive: true });
  await writeFile(
    join(root, "demo", "SKILL.md"),
    [
      "---",
      "name: demo",
      "description: Does the thing. Declines when asked for other things.",
      "---",
      "Do the thing. Check the output before claiming it is done.",
      "Read rules/alpha.md.",
      "",
    ].join("\n"),
  );
  await writeFile(
    join(root, "demo", "rules", "alpha.md"),
    "---\nid: demo.alpha\nowner: demo\ncanonical: true\nseverity: flaw\nreferences: []\n---\nDecision: Keep the check close to the step it guards.\nUse when: A guarded step changes.\nDo: Inspect the step.\nAvoid: Unsupported claims.\nVerify: Confirm the result.\n",
  );
  await writeFile(
    join(root, "flawed", "SKILL.md"),
    ["---", "name: other", "---", "Read rules/empty.md.", "body\n".repeat(600)].join("\n"),
  );
  await writeFile(join(root, "flawed", "rules", "empty.md"), "\n\n");
  return { base, root };
}

test("vloop lint runs fully offline and reports the static findings", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const out = join(base, "out");
  const metrics = join(base, "metrics");
  const result = await runCli(["lint", "all", "--root", root, "--out", out, "--metrics", metrics]);
  assert.equal(result.code, 1, result.output);

  const document = JSON.parse(await readFile(join(out, "lint.result.json"), "utf8")) as {
    command: string;
    summary: {
      targets: Array<{ target: string; verdict: string; findings: Array<{ checkId: string }> }>;
    };
  };
  assert.equal(document.command, "lint");
  assert.deepEqual(
    document.summary.targets.map((target) => [target.target, target.verdict]),
    [
      ["skill:demo", "clean"],
      ["skill:flawed", "finding"],
    ],
  );
  const flawed = document.summary.targets.find((target) => target.target === "skill:flawed")!;
  assert.deepEqual(flawed.findings.map((finding) => finding.checkId).sort(), [
    "EMPTY_RULE",
    "MISSING_DESCRIPTION",
    "NAME_MISMATCH",
    "RULE_BLOCKS_INVALID",
    "RULE_METADATA_INVALID",
    "SKILL_BODY_TOO_LONG",
  ]);
  assert.ok((await readFile(join(out, "lint.report.md"), "utf8")).includes("skill:flawed"));

  const names = (await readdir(metrics)).sort();
  assert.equal(names.length, 2, names.join(","));
  const byTarget: Record<string, string> = {};
  for (const name of names) {
    const record = JSON.parse(await readFile(join(metrics, name), "utf8")) as {
      tool: string;
      target: string;
      verdict: string;
    };
    assert.equal(record.tool, "vloop/lint");
    byTarget[record.target] = record.verdict;
  }
  assert.deepEqual(byTarget, { "skill:demo": "clean", "skill:flawed": "finding" });
});

test("vloop verify turns a bundle that cannot load into a defect", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const out = join(base, "out");
  const result = await runCli([
    "verify",
    "flawed",
    "--root",
    root,
    "--out",
    out,
    "--metrics",
    join(base, "m"),
  ]);
  assert.equal(result.code, 1, result.output);
  const document = JSON.parse(await readFile(join(out, "verify.result.json"), "utf8")) as {
    summary: { targets: Array<{ target: string; findings: Array<{ checkId: string }> }> };
  };
  const findings = document.summary.targets.flatMap((target) => target.findings);
  assert.ok(
    findings.some((finding) => finding.checkId === "CONTRACT_INVALID"),
    JSON.stringify(findings),
  );
});

test("C-00: lint and verify name a missing installed entry independently of eval loading", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  for (const command of ["lint", "verify"]) {
    const out = join(base, command);
    const result = await runCli([
      command,
      "skill:missing",
      "--root",
      root,
      "--out",
      out,
      "--metrics",
      join(base, "metrics"),
    ]);
    assert.equal(result.code, 1, result.output);
    const document = JSON.parse(await readFile(join(out, `${command}.result.json`), "utf8"));
    assert.ok(
      document.summary.targets
        .flatMap((target: { findings: { checkId: string }[] }) => target.findings)
        .some((finding: { checkId: string }) => finding.checkId === "MISSING_SKILL_ENTRY"),
    );
  }
});

test("vloop standardize is a no-op without eval files", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const result = await runCli([
    "standardize",
    "demo",
    "--root",
    root,
    "--out",
    join(base, "out"),
    "--metrics",
    join(base, "m"),
  ]);
  assert.equal(result.code, 0, result.output);
  assert.ok(result.output.includes("0 manifest(s) out of date"), result.output);
});

const SHARED = "../../../tools/verification-loop/shared/index.ts";

test("vloop standardize declares only scenario modules, never harness code beside them", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  await writeFile(
    join(evals, "run-evals.ts"),
    "// Loads ScenarioData modules and runs them.\nexport const run = () => 1;\n",
  );
  const args = ["standardize", "demo", "--root", root, "--out", join(base, "out"), "--write"];
  const harnessOnly = await runCli([...args, "--metrics", join(base, "m1")]);
  assert.equal(harnessOnly.code, 0, harnessOnly.output);
  await assert.rejects(
    readFile(join(evals, "manifest.ts"), "utf8"),
    "no manifest for harness only",
  );
  await writeFile(
    join(evals, "cases.ts"),
    `import type { ScenarioData } from "${SHARED}";\nexport default [] satisfies ScenarioData[];\n`,
  );
  await runCli([...args, "--metrics", join(base, "m2")]);
  const manifest = await readFile(join(evals, "manifest.ts"), "utf8");
  assert.ok(manifest.includes('"cases.ts"'), manifest);
  assert.ok(!manifest.includes("run-evals.ts"), manifest);
});

test("vloop standardize ignores formatting and keeps declared groups on rewrite", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  const scenarioModule = `import type { ScenarioData } from "${SHARED}";\nexport default [];\n`;
  await writeFile(join(evals, "cases.ts"), scenarioModule);
  await writeFile(
    join(evals, "manifest.ts"),
    [
      "export default {",
      '  skill: "demo",',
      '  groups: ["core"],',
      '  scenarios: { development: ["cases.ts"], confirmation: [] },',
      '  defaults: { models: ["m"], samples: 4, timeoutSeconds: 600 },',
      "};",
      "",
    ].join("\n"),
  );
  const args = ["standardize", "demo", "--root", root, "--out", join(base, "out")];
  const formatted = await runCli([...args, "--metrics", join(base, "m1")]);
  assert.ok(formatted.output.includes("0 manifest(s) out of date"), formatted.output);
  await writeFile(join(evals, "more.ts"), scenarioModule);
  await runCli([...args, "--write", "--metrics", join(base, "m2")]);
  const manifest = await readFile(join(evals, "manifest.ts"), "utf8");
  assert.match(manifest, /"groups": \[\s*"core"\s*\]/, manifest);
  assert.ok(manifest.includes('"more.ts"'), manifest);
});

test("vloop standardize keeps a declared confirmation file held out", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  const scenarioModule = `import type { ScenarioData } from "${SHARED}";\nexport default [];\n`;
  await writeFile(join(evals, "cases.ts"), scenarioModule);
  await writeFile(join(evals, "held-out.ts"), scenarioModule);
  await writeFile(
    join(evals, "manifest.ts"),
    [
      "export default {",
      '  skill: "demo",',
      "  groups: [],",
      '  scenarios: { development: ["cases.ts"], confirmation: ["held-out.ts"] },',
      '  defaults: { models: ["m"], samples: 4, timeoutSeconds: 600 },',
      "};",
      "",
    ].join("\n"),
  );
  const args = ["standardize", "demo", "--root", root, "--out", join(base, "out")];
  const unchanged = await runCli([...args, "--metrics", join(base, "m1")]);
  assert.ok(unchanged.output.includes("0 manifest(s) out of date"), unchanged.output);
  await writeFile(join(evals, "more.ts"), scenarioModule);
  await runCli([...args, "--write", "--metrics", join(base, "m2")]);
  const manifest = await readFile(join(evals, "manifest.ts"), "utf8");
  assert.match(manifest, /"confirmation": \[\s*"held-out.ts"\s*\]/, manifest);
  assert.match(manifest, /"development": \[\s*"cases.ts",\s*"more.ts"\s*\]/, manifest);
});

test("vloop evaluate and compare refuse before spending without scenarios", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  for (const command of ["evaluate", "compare"]) {
    const result = await runCli([command, "demo", "--root", root]);
    assert.equal(result.code, 2, `${command}: ${result.output}`);
    assert.match(result.output, /no scenario/);
  }
});

test("vloop judge refuses without a stored run", async (t) => {
  const { base } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const noFile = await runCli(["judge"]);
  assert.equal(noFile.code, 2);
  assert.ok(noFile.output.includes("judge needs --file"), noFile.output);
  const missing = await runCli(["judge", "--file", join(base, "nope.json")]);
  assert.equal(missing.code, 2);
  assert.ok(missing.output.includes("judge failed"), missing.output);
});

test("vloop report aggregates the records it can read", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const metrics = join(base, "metrics");
  const lint = await runCli([
    "lint",
    "all",
    "--root",
    root,
    "--out",
    join(base, "out"),
    "--metrics",
    metrics,
  ]);
  assert.equal(lint.code, 1, lint.output);

  const empty = await runCli([
    "report",
    "--metrics",
    join(base, "no-such-dir"),
    "--out",
    join(base, "rep0"),
  ]);
  assert.equal(empty.code, 0, empty.output);
  assert.ok(empty.output.includes("0 record(s) over 0 target(s)"), empty.output);

  const full = await runCli(["report", "--metrics", metrics, "--out", join(base, "rep1")]);
  assert.equal(full.code, 0, full.output);
  assert.ok(full.output.includes("2 record(s) over 2 target(s)"), full.output);
});

test("verify resolves a rule target in a topic folder and names a missing one", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  await mkdir(join(root, "demo", "topic", "rules"), { recursive: true });
  await writeFile(
    join(root, "demo", "topic", "rules", "beta.md"),
    "---\nid: demo.beta\nowner: demo\ncanonical: true\nseverity: flaw\nreferences: []\n---\nDecision: Keep the topic rule close to its step.\nUse when: A topic step changes.\nDo: Inspect the step.\nAvoid: Unsupported claims.\nVerify: Confirm the result.\n",
  );
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  await writeFile(
    join(evals, "manifest.ts"),
    `export default ${JSON.stringify({
      skill: "demo",
      groups: [],
      scenarios: { development: ["dev.ts"], confirmation: [] },
      defaults: { models: ["m"], samples: 1, timeoutSeconds: 60 },
    })};\n`,
  );
  const scenario = (id: string, path: string, task = "do it") => ({
    id,
    target: { kind: "rule", path },
    task,
    criteria: { must: ["says done"], mustNot: [] },
  });
  await writeFile(
    join(evals, "dev.ts"),
    `export default ${JSON.stringify([
      scenario("nested", "topic/rules/beta.md"),
      scenario("absent", "topic/rules/missing.md", "Review the change on {{branch}}."),
    ])};\n`,
  );
  const out = join(base, "out");
  await runCli(["verify", "demo", "--root", root, "--out", out, "--metrics", join(base, "m")]);
  const document = JSON.parse(await readFile(join(out, "verify.result.json"), "utf8")) as {
    summary: { targets: Array<{ findings: Array<{ checkId: string; location: string }> }> };
  };
  const findings = document.summary.targets.flatMap((target) => target.findings);
  const missing = findings
    .filter((finding) => finding.checkId === "SCENARIO_TARGET_MISSING")
    .map((finding) => finding.location);
  assert.deepEqual(missing, ["absent.target"]);
  // Verifying the skill lints the prompts of its rule-targeted scenarios too.
  assert.ok(
    findings.some((finding) => finding.checkId === "P-04" && finding.location === "demo/absent"),
    JSON.stringify(findings),
  );
});

test("evaluating a skill runs its rule-targeted scenarios, and a nested rule is selectable", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  await mkdir(join(root, "demo", "topic", "rules"), { recursive: true });
  await writeFile(join(root, "demo", "topic", "rules", "beta.md"), "Decision: keep it.\n");
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  await writeFile(
    join(evals, "manifest.ts"),
    `export default ${JSON.stringify({
      skill: "demo",
      groups: [],
      scenarios: { development: ["dev.ts"], confirmation: [] },
      defaults: { models: ["test/model"], samples: 1, timeoutSeconds: 60 },
    })};\n`,
  );
  const criteria = { must: ["answers the task"], mustNot: [] };
  await writeFile(
    join(evals, "dev.ts"),
    `export default ${JSON.stringify([
      { id: "whole", target: { kind: "skill" }, task: "whole-task", criteria },
      { id: "top", target: { kind: "rule", path: "rules/alpha.md" }, task: "top-task", criteria },
      {
        id: "nested",
        target: { kind: "rule", path: "topic/rules/beta.md" },
        task: "nested-task",
        criteria,
      },
    ])};\n`,
  );
  const conclusion = { status: "concluded" as const, stopReason: "stop", finalText: "Done." };
  const evaluate = async (selector: string, out: string) => {
    const tasks: string[] = [];
    const result = await runCli(
      ["evaluate", selector, "--root", root, "--out", join(base, out), "--model", "test/model"],
      {
        preflight: {
          modelsPath: join(base, "absent-models.yml"),
          runner: async () => ({ conclusion }),
        },
        runner: async (request) => {
          tasks.push(request.prompt);
          return { conclusion };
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
    assert.equal(result.code, 0, result.output);
    return tasks.sort();
  };
  assert.deepEqual(await evaluate("skill:demo", "skill"), [
    "nested-task",
    "top-task",
    "whole-task",
  ]);
  assert.deepEqual(await evaluate("rule:demo/topic/rules/beta.md", "rule"), ["nested-task"]);
});

test("concurrent judge invocations each reach their own endpoint and model", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  await writeFile(
    join(evals, "manifest.ts"),
    `export default ${JSON.stringify({
      skill: "demo",
      groups: [],
      scenarios: { development: ["dev.ts"], confirmation: [] },
      defaults: { models: ["m"], samples: 1, timeoutSeconds: 60 },
    })};\n`,
  );
  await writeFile(
    join(evals, "dev.ts"),
    // Rule-targeted, so the file-only judge below must expand the run's skill into its rules.
    `export default [{ id: "s1", target: { kind: "rule", path: "rules/alpha.md" }, task: "do it", criteria: { must: ["says done"], mustNot: [] } }];\n`,
  );
  const transcript = join(base, "final.txt");
  await writeFile(transcript, "Done.");
  const runFile = join(base, "run.json");
  await writeFile(
    runFile,
    JSON.stringify({
      ranAt: "2026-10-01T00:00:00.000Z",
      command: "evaluate",
      model: "m",
      targets: ["skill:demo"],
      failures: [],
      judge: { host: "api.typesafe.ai", model: "jev-latest" },
      samples: [
        {
          id: "s-skill:demo-s1-0",
          scenario: "s1",
          target: "skill:demo",
          arm: "single",
          status: "concluded",
          durationMs: 1,
          stopReason: "stop",
          answerRef: "sha256:x",
          transcriptPath: transcript,
          attempts: [],
          failures: [],
          verifier: null,
          quality: null,
        },
      ],
    }),
  );
  const seen: Array<{ url: string; model: unknown }> = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: { body: string }) => {
    seen.push({ url: String(url), model: JSON.parse(init.body).model });
    return { ok: true, status: 200, json: async () => ({ answers: {} }) };
  }) as unknown as typeof globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  const judge = (port: number, model: string) =>
    runCli([
      "judge",
      "skill:demo",
      "--file",
      runFile,
      "--root",
      root,
      "--out",
      join(base, `out-${port}`),
      "--judge-endpoint",
      `http://127.0.0.1:${port}/v1/systemone`,
      "--judge-model",
      model,
    ]);
  await Promise.all([judge(1, "model-a"), judge(2, "model-b")]);
  for (const [port, model] of [
    [1, "model-a"],
    [2, "model-b"],
  ] as const) {
    const written = JSON.parse(
      await readFile(join(base, `out-${port}`, "judge.result.json"), "utf8"),
    );
    assert.deepEqual(written.judge, { host: `127.0.0.1:${port}`, model });
  }
  assert.ok(seen.length >= 2, JSON.stringify(seen));
  for (const call of seen) {
    assert.equal(
      call.model,
      call.url.includes(":1/") ? "model-a" : "model-b",
      JSON.stringify(seen),
    );
  }
  assert.ok(
    seen.some((call) => call.url.includes(":1/")) && seen.some((call) => call.url.includes(":2/")),
  );
  // The documented form, `vloop judge --file <run.json>`, takes its targets from the run.
  const fileOnly = await runCli([
    "judge",
    "--file",
    runFile,
    "--root",
    root,
    "--out",
    join(base, "out-file"),
  ]);
  assert.ok(fileOnly.output.includes(" 0 without a loaded scenario"), fileOnly.output);
  const written = JSON.parse(await readFile(join(base, "out-file", "judge.result.json"), "utf8"));
  assert.notEqual(written.samples[0].quality, null, JSON.stringify(written.samples[0]));
});

test("judge reports concluded samples whose scenario no selector loaded, instead of scoring none silently", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const transcript = join(base, "final.txt");
  await writeFile(transcript, "Done.");
  const runFile = join(base, "run.json");
  await writeFile(
    runFile,
    JSON.stringify({
      ranAt: "2026-10-01T00:00:00.000Z",
      command: "compare",
      model: "m",
      targets: ["skill:demo"],
      failures: [],
      judge: { host: "api.typesafe.ai", model: "jev-latest" },
      samples: [
        {
          id: "s-skill:demo-s1-0",
          scenario: "s1",
          target: "skill:demo",
          arm: "baseline",
          status: "concluded",
          durationMs: 1,
          stopReason: "stop",
          answerRef: "sha256:x",
          transcriptPath: transcript,
          attempts: [],
          failures: [],
          verifier: null,
          quality: null,
        },
      ],
    }),
  );
  const result = await runCli([
    "judge",
    "--file",
    runFile,
    "--root",
    root,
    "--out",
    join(base, "out"),
  ]);
  assert.equal(result.code, 1, result.output);
  assert.ok(result.output.includes("1 without a loaded scenario"), result.output);
});

test("unknown scenario partitions are usage errors before any work", async () => {
  for (const command of ["evaluate", "compare"]) {
    const result = await runCli([command, "--partition", "training"]);
    assert.equal(result.code, 2);
    assert.match(result.output, /partition needs development or confirmation/);
  }
});

test("CLI evaluation partitions keep held-out scenarios quarantined and record selection", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  await writeFile(
    join(evals, "manifest.ts"),
    `export default ${JSON.stringify({
      skill: "demo",
      groups: [],
      scenarios: { development: ["dev.ts"], confirmation: ["held.ts"] },
      defaults: { models: ["test/model"], samples: 1, timeoutSeconds: 60 },
    })};\n`,
  );
  for (const [file, id] of [
    ["dev.ts", "development-task"],
    ["held.ts", "confirmation-task"],
  ]) {
    await writeFile(
      join(evals, file!),
      `export default [{ id: ${JSON.stringify(id)}, target: { kind: "skill" }, task: ${JSON.stringify(id)}, criteria: { must: ["answers the task"], mustNot: [] } }];\n`,
    );
  }
  const conclusion = { status: "concluded" as const, stopReason: "stop", finalText: "Done." };
  const { Run } = await import("./shared/contracts.ts");
  const refuseUnexpectedGeneration = {
    preflight: {
      modelsPath: join(base, "absent-models.yml"),
      runner: async () => {
        throw new Error("Unexpected readiness in refusal test");
      },
    },
    runner: async () => {
      throw Object.assign(new Error("Unexpected sample in refusal test"), {
        kind: "configuration",
      });
    },
  };
  for (const command of ["evaluate", "compare"]) {
    for (const partition of ["development", "confirmation"] as const) {
      const out = join(base, `${command}-${partition}`);
      const tasks: string[] = [];
      const argv = [
        command,
        "skill:demo",
        "--root",
        root,
        "--out",
        out,
        "--model",
        "test/model",
        "--baseline-ref",
        "none",
        "--candidate-ref",
        "none",
      ];
      if (partition === "confirmation") argv.push("--partition", partition);
      const result = await runCli(argv, {
        preflight: {
          modelsPath: join(base, "absent-models.yml"),
          runner: async () => ({ conclusion }),
        },
        runner: async (request) => {
          tasks.push(request.prompt);
          return { conclusion };
        },
        judge: async () => ({
          qualityScore: 1,
          criteriaResults: [],
          decided: 1,
          met: 1,
          unknown: [],
        }),
      });
      assert.equal(result.code, 0, result.output);
      assert.ok(tasks.every((task) => task === `${partition}-task`));
      assert.equal(tasks.length, command === "evaluate" ? 1 : 2);
      const path = join(out, command === "compare" ? "compare.run.json" : "evaluate.result.json");
      const run = Run.parse(JSON.parse(await readFile(path, "utf8")));
      assert.equal(run.partition, partition);
      assert.match(result.output, new RegExp(`partition: ${partition}`));
      assert.match(
        await readFile(join(out, `${command}.report.md`), "utf8"),
        new RegExp(`Partition: \\*\\*${partition}\\*\\*`),
      );
    }
  }
  for (const command of ["evaluate", "compare"]) {
    for (const [partition, scenario] of [
      ["development", "confirmation-task"],
      ["confirmation", "development-task"],
    ]) {
      const result = await runCli(
        [
          command,
          "skill:demo",
          "--root",
          root,
          "--partition",
          partition!,
          "--scenario",
          scenario!,
          "--judge-model",
          "not-validated",
        ],
        refuseUnexpectedGeneration,
      );
      assert.equal(result.code, 2);
      assert.match(result.output, /no scenario/);
    }
  }
  const heldOnly = await fixture();
  t.after(() => rm(heldOnly.base, { recursive: true, force: true }));
  const heldEvals = join(heldOnly.root, "demo", "evals");
  await mkdir(heldEvals, { recursive: true });
  await writeFile(
    join(heldEvals, "manifest.ts"),
    `export default ${JSON.stringify({
      skill: "demo",
      groups: [],
      scenarios: { development: [], confirmation: ["held.ts"] },
      defaults: { models: ["test/model"], samples: 1, timeoutSeconds: 60 },
    })};\n`,
  );
  await writeFile(
    join(heldEvals, "held.ts"),
    'export default [{ id: "held", target: { kind: "skill" }, task: "held-out task", criteria: { must: ["answers"], mustNot: [] } }];\n',
  );
  for (const command of ["evaluate", "compare"]) {
    const empty = await runCli(
      [
        command,
        "skill:demo",
        "--root",
        heldOnly.root,
        "--baseline-ref",
        "none",
        "--candidate-ref",
        "none",
      ],
      refuseUnexpectedGeneration,
    );
    assert.equal(empty.code, 2);
    assert.match(empty.output, /no scenario/);
  }
});

test("C-11: skill lint includes rule-target scenarios in its declared suite coverage", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const evals = join(root, "demo", "evals");
  await mkdir(evals, { recursive: true });
  await writeFile(
    join(evals, "manifest.ts"),
    `export default {
    skill: "demo", groups: [], scenarios: { development: ["cases.ts"], confirmation: [] },
    defaults: { models: ["local/test"], samples: 1, timeoutSeconds: 1 }
  };`,
  );
  await writeFile(
    join(evals, "cases.ts"),
    `export default [{
    id: "alpha-case", target: { kind: "rule", path: "rules/alpha.md" },
    task: "Fix this component. <state>The change returns the wrong value.</state>",
    criteria: { must: ["Corrects the return value."], mustNot: [] }
  }];`,
  );
  const out = join(base, "out");
  await runCli([
    "lint",
    "skill:demo",
    "--root",
    root,
    "--out",
    out,
    "--metrics",
    join(base, "metrics"),
  ]);
  const document = JSON.parse(await readFile(join(out, "lint.result.json"), "utf8"));
  const findings = document.summary.targets.flatMap(
    (target: { findings: { checkId: string }[] }) => target.findings,
  );
  assert.deepEqual(
    findings.filter((finding: { checkId: string }) =>
      ["RULE_WITHOUT_POSITIVE_SCENARIO", "NO_SCENARIOS", "COST_UNDISCLOSED"].includes(
        finding.checkId,
      ),
    ),
    [],
  );
});

test("vloop verify and lint execute wrong/right overlays and refuse a non-discriminating verifier", async (t) => {
  const { base, root } = await fixture();
  t.after(() => rm(base, { recursive: true, force: true }));
  const evals = join(root, "demo", "evals");
  for (const dir of ["fixtures/s1", "controls/s1/wrong", "controls/s1/right"]) {
    await mkdir(join(evals, dir), { recursive: true });
  }
  await writeFile(join(evals, "fixtures/s1/answer.json"), '{"correct":null}');
  await writeFile(join(evals, "controls/s1/wrong/answer.json"), '{"correct":false}');
  await writeFile(join(evals, "controls/s1/right/answer.json"), '{"correct":true}');
  await writeFile(
    join(evals, "manifest.ts"),
    `export default {
    skill: "demo", groups: [], scenarios: {development:["cases.ts"],confirmation:[]},
    defaults:{models:["offline"],samples:1,timeoutSeconds:10}
  };`,
  );
  await writeFile(
    join(evals, "cases.ts"),
    `export default [{
    id:"s1",target:{kind:"skill"},task:"Repair the result",criteria:{must:[],mustNot:[]},
    fixture:"fixtures/s1",verifier:"verify.mjs",controls:"controls/s1"
  }];`,
  );
  for (const [body, expectedCode, expectedFinding] of [
    ["process.exitCode=0;", 1, "VERIFIER_ACCEPTS_WRONG"],
    ["process.exitCode=1;", 1, "VERIFIER_REJECTS_RIGHT"],
    [
      "import {readFileSync} from 'node:fs';process.exitCode=JSON.parse(readFileSync('answer.json','utf8')).correct===true?0:1;",
      0,
      null,
    ],
  ] as const) {
    await writeFile(join(evals, "verify.mjs"), body);
    const out = join(base, `verify-controls-${expectedFinding ?? "correct"}`);
    const result = await runCli([
      "verify",
      "demo",
      "--root",
      root,
      "--out",
      out,
      "--metrics",
      join(base, "metrics"),
    ]);
    assert.equal(result.code, expectedCode, result.output);
    const report = JSON.parse(await readFile(join(out, "verify.result.json"), "utf8"));
    const codes = report.summary.targets
      .flatMap((row: { findings: { checkId: string }[] }) => row.findings.map((f) => f.checkId))
      .filter((code: string) => code.startsWith("VERIFIER_"));
    assert.deepEqual(codes, expectedFinding ? [expectedFinding] : []);
    const stored = report.summary.verifierControls?.["skill:demo"]?.s1;
    const expectedExits =
      expectedFinding === "VERIFIER_ACCEPTS_WRONG"
        ? [0, 0]
        : expectedFinding === "VERIFIER_REJECTS_RIGHT"
          ? [1, 1]
          : [1, 0];
    assert.deepEqual([stored?.wrong?.exitCode, stored?.right?.exitCode], expectedExits);

    const lintOut = join(base, `lint-controls-${expectedFinding ?? "correct"}`);
    await runCli([
      "lint",
      "demo",
      "--root",
      root,
      "--out",
      lintOut,
      "--metrics",
      join(base, "metrics"),
    ]);
    const linted = JSON.parse(await readFile(join(lintOut, "lint.result.json"), "utf8"));
    assert.deepEqual(
      linted.summary.targets
        .flatMap((row: { findings: { checkId: string }[] }) => row.findings.map((f) => f.checkId))
        .filter((code: string) => code.startsWith("VERIFIER_")),
      expectedFinding ? [expectedFinding] : [],
      "lint reports the same control result as verify",
    );
  }
});
