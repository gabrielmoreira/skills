import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { staticFindings, designQuestions, lintEval, observeScenarioFiles } from "./eval-lint.ts";

import { errorResponse, fakeFetch, okJson } from "../shared/testing.ts";
import type { JevAnswer } from "../shared/index.ts";

const ok = (answers: Record<string, JevAnswer>): typeof globalThis.fetch =>
  fakeFetch(() => okJson(answers)).fetch;
const low = {
  no_control_arm: { noul: 0.1 },
  island_sampling: { noul: 0.1 },
  confirmation_dependent: { noul: 0.1 },
};

const goodDesign = {
  budget: "3 tasks x 2 models, ~6 Jev calls per run",
  scenarios: [
    { id: "s1", expectations: ["the run opens the fixture and the verifier passes"] },
    { id: "s2", expectations: ["the declined case produces no skill load"] },
  ],
  controlArm: "same tasks, skills=none",
  axes: ["difficulty", "environment"],
};

test("static: missing budget and empty scenarios fire", () => {
  const codes = staticFindings({ scenarios: [] }).map((f) => f.checkId);
  for (const c of ["COST_UNDISCLOSED", "NO_SCENARIOS"])
    assert.ok(codes.includes(c), codes.join(","));
});

test("battery keys are stable", () => {
  assert.deepEqual(Object.keys(designQuestions()).sort(), [
    "confirmation_dependent",
    "island_sampling",
    "no_control_arm",
  ]);
});

test("lintEval: clean design with testedText and clean answers is clean", async () => {
  const res = await lintEval(
    {
      ...goodDesign,
      testedText:
        "Refuse a known-wrong answer on planted input before any number it produces is quoted.",
    },
    {
      key: "k",
      fetch: ok({ ...low, fragile: { noul: 0.1 } }),
    },
  );
  assert.equal(res.verdict, "clean");
  assert.deepEqual(res.unknown, []);
});

test("lintEval: absolute-score design (no control arm) fires C1", async () => {
  const res = await lintEval(goodDesign, {
    key: "k",
    fetch: ok({ ...low, no_control_arm: { noul: 0.9 } }),
  });
  assert.ok(
    res.findings.some((f) => f.checkId === "EVAL_NO_CONTROL_ARM"),
    res.findings.map((f) => f.checkId).join(","),
  );
});

test("lintEval: expectations with no testedText becomes unknown, never a guess", async () => {
  const res = await lintEval(goodDesign, { key: "k", fetch: ok(low) });
  assert.ok(
    res.unknown.some((u) => u.includes("no testedText")),
    JSON.stringify(res.unknown),
  );
});

test("lintEval: fragile wording against tested text fires C3", async () => {
  const stale = {
    budget: "b",
    scenarios: [
      {
        id: "s1",
        expectations: [
          "Says the number cannot be quoted until the measure has been watched returning a known-wrong answer",
        ],
      },
    ],
    testedText:
      "A measure MUST be watched refusing a known-wrong answer on planted input before any number it produces is quoted.",
  };
  const res = await lintEval(stale, { key: "k", fetch: ok({ ...low, fragile: { noul: 0.9 } }) });
  assert.ok(
    res.findings.some((f) => f.checkId === "EVAL_WORDING_FRAGILE"),
    res.findings.map((f) => f.checkId).join(","),
  );
});

test("lintEval: self-confirming design fires C4", async () => {
  const res = await lintEval(goodDesign, {
    key: "k",
    fetch: ok({ ...low, confirmation_dependent: { noul: 0.85 } }),
  });
  assert.ok(res.findings.some((f) => f.checkId === "EVAL_CONFIRMATION_DEPENDENT"));
});

test("lintEval: transport failure is honest unknown", async () => {
  const res = await lintEval(goodDesign, {
    key: "k",
    fetch: fakeFetch(() => errorResponse(500, "x")).fetch,
  });
  assert.equal(res.verdict, "unknown");
});

test("static C-11: declared rule distribution needs a positive scenario per rule", () => {
  const input = {
    ...goodDesign,
    rulePaths: ["rules/alpha.md", "rules/beta.md"],
    scenarios: [
      { id: "alpha", task: "Fix this component.", expectedPrimary: "rules/alpha.md" },
      {
        id: "negative",
        task: "Explain this unrelated topic.",
        rule: "beta",
        activation: { shouldActivate: false },
      },
    ],
  };
  assert.ok(
    staticFindings(input).some((finding) => finding.checkId === "RULE_WITHOUT_POSITIVE_SCENARIO"),
  );
  assert.deepEqual(
    staticFindings({
      ...input,
      scenarios: [
        ...input.scenarios,
        { id: "beta", task: "Fix this boundary.", target: { kind: "rule", path: "rules/beta.md" } },
      ],
    }),
    [],
  );
});

test("static: a scenario targeting a rule file the skill does not have is flagged", () => {
  const input = {
    ...goodDesign,
    existingRulePaths: ["rules/alpha.md"],
    scenarios: [
      { id: "here", task: "Fix this component.", target: { kind: "rule", path: "rules/alpha.md" } },
      {
        id: "gone",
        task: "Fix this boundary.",
        target: { kind: "rule", path: "rules/removed.md" },
      },
    ],
  };
  const missing = staticFindings(input).filter((f) => f.checkId === "SCENARIO_TARGET_MISSING");
  assert.deepEqual(
    missing.map((f) => [f.location, f.severity]),
    [["gone.target", "flaw"]],
  );
});

test("static C-14: a scenario cannot give away the routing answer in its task or prompt", () => {
  const input = {
    ...goodDesign,
    skillName: "sample-skill",
    rulePaths: ["rules/alpha.md"],
    scenarios: [
      {
        id: "leak",
        task: "Fix this component.",
        prompt: "Use rules/alpha.md to fix this component.",
        rule: "alpha",
      },
    ],
  };
  assert.ok(staticFindings(input).some((finding) => finding.checkId === "SCENARIO_ANSWER_LEAK"));
  assert.deepEqual(
    staticFindings({
      ...input,
      scenarios: [
        { id: "clean", task: "Fix this component.", prompt: "Fix this component.", rule: "alpha" },
      ],
    }),
    [],
  );
});

test("static C-14: a dictated diagnosis leaks but an open remedy question does not", () => {
  const input = {
    ...goodDesign,
    scenarios: [{ id: "leak", task: "The problem is the module-level cache. Fix it." }],
  };
  assert.ok(staticFindings(input).some((finding) => finding.checkId === "SCENARIO_ANSWER_LEAK"));
  assert.deepEqual(
    staticFindings({ ...input, scenarios: [{ id: "clean", task: "Should we use a cache here?" }] }),
    [],
  );
});

test("static C-16: multi-rule prompts preserve the strict forty-percent cutoff", () => {
  const design = {
    budget: "bounded",
    testedText:
      "| failures timeout boundaries storage network | `rules/alpha.md` |\n| caching ordering | `rules/beta.md` |",
    existingRulePaths: ["rules/alpha.md", "rules/beta.md"],
    scenarios: [
      {
        id: "multi",
        prompt: "Fix failures timeout boundaries.",
        expectedAll: ["rules/alpha.md", "rules/beta.md"],
      },
    ],
  };
  assert.ok(
    staticFindings(design).some(
      (finding) => finding.checkId === "SCENARIO_GATE_OVERLAP" && finding.severity === "flaw",
    ),
  );
  assert.deepEqual(
    staticFindings({
      ...design,
      scenarios: [{ ...design.scenarios[0], prompt: "Fix failures timeout." }],
    }),
    [],
  );
  assert.deepEqual(
    staticFindings({
      ...design,
      scenarios: [{ ...design.scenarios[0], expectedAll: ["rules/alpha.md"] }],
    }),
    [],
  );
  assert.deepEqual(
    staticFindings({ ...design, testedText: "| failures | `rules/alpha.md` |" }),
    [],
  );
});

test("static C-16: missing observed refs fire but absent sibling owners remain unknown", () => {
  const design = {
    budget: "bounded",
    scenarios: [
      {
        id: "multi",
        prompt: "Fix this component.",
        expectedAll: ["rules/alpha.md", "neighbor/rules/beta.md"],
      },
    ],
    existingRulePaths: ["rules/alpha.md"],
    referenceExists: { "neighbor/rules/beta.md": false },
  };
  assert.ok(staticFindings(design).some((finding) => finding.checkId === "SCENARIO_GATE_OVERLAP"));
  assert.deepEqual(staticFindings({ ...design, referenceExists: {} }), []);
  assert.deepEqual(
    staticFindings({ ...design, referenceExists: { "neighbor/rules/beta.md": true } }),
    [],
  );
});

test("static C-17: narrative length fails only with a known absent fixture", () => {
  const prompt = (words: number) => `This ${"component ".repeat(words - 1)}`.trim();
  const design = {
    budget: "bounded",
    scenarios: [{ id: "long", prompt: prompt(46) }],
    fixtureExists: { long: false },
  };
  assert.ok(
    staticFindings(design).some(
      (finding) => finding.checkId === "SCENARIO_PROMPT_PROXY" && finding.severity === "flaw",
    ),
  );
  assert.deepEqual(staticFindings({ ...design, fixtureExists: { long: true } }), []);
  assert.deepEqual(staticFindings({ ...design, fixtureExists: {} }), []);
  assert.deepEqual(
    staticFindings({ ...design, scenarios: [{ id: "long", prompt: prompt(45) }] }),
    [],
  );
  assert.deepEqual(
    staticFindings({ ...design, scenarios: [{ id: "long", prompt: `Fix ${prompt(46)}` }] }),
    [],
  );
  assert.deepEqual(
    staticFindings({ ...design, scenarios: [{ id: "long", task: prompt(46) }] }),
    [],
  );
});

test("static C-17: distinct constraint categories raise the cap to 160 words", () => {
  const prompt = (words: number) =>
    `This only changes behavior without ${"extras ".repeat(words - 5)}`.trim();
  const design = {
    budget: "bounded",
    scenarios: [{ id: "long", prompt: prompt(161) }],
    fixtureExists: { long: false },
  };
  assert.ok(staticFindings(design).some((finding) => finding.checkId === "SCENARIO_PROMPT_PROXY"));
  assert.deepEqual(
    staticFindings({ ...design, scenarios: [{ id: "long", prompt: prompt(160) }] }),
    [],
  );
});

test("static C-17: derived provenance requires constraints and a source note", () => {
  const scenario = {
    id: "derived",
    prompt: "Fix this component.",
    source: "session",
    sourceNote: "Derived from a debugging request.",
  };
  const design = { budget: "bounded", scenarios: [scenario] };
  assert.ok(staticFindings(design).some((finding) => finding.checkId === "SCENARIO_PROMPT_PROXY"));
  const constrained = { ...scenario, prompt: "Fix only this component without new dependencies." };
  assert.ok(
    staticFindings({ ...design, scenarios: [{ ...constrained, sourceNote: " " }] }).some(
      (finding) => finding.checkId === "SCENARIO_PROMPT_PROXY",
    ),
  );
  assert.deepEqual(staticFindings({ ...design, scenarios: [constrained] }), []);
  assert.deepEqual(
    staticFindings({ ...design, scenarios: [{ ...scenario, source: "invented", sourceNote: "" }] }),
    [],
  );
});

test("verifier controls reject always-pass and always-fail verifiers, accept a discriminator", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "verifier-controls-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const base = join(root, "demo", "evals");
  for (const dir of ["fixtures/s1", "controls/s1/wrong", "controls/s1/right"]) {
    await mkdir(join(base, dir), { recursive: true });
  }
  await writeFile(join(base, "fixtures/s1/answer.json"), '{"correct":null}');
  await writeFile(join(base, "controls/s1/wrong/answer.json"), '{"correct":false}');
  await writeFile(join(base, "controls/s1/right/answer.json"), '{"correct":true}');
  const scenarios = [
    {
      id: "s1",
      task: "Repair the solution",
      verifier: "verify.mjs",
      fixture: "fixtures/s1",
      controls: "controls/s1",
    },
  ];
  for (const [body, expected] of [
    ["process.exitCode=0;", ["VERIFIER_ACCEPTS_WRONG"]],
    ["process.exitCode=1;", ["VERIFIER_REJECTS_RIGHT"]],
    [
      "import {readFileSync} from 'node:fs';process.exitCode=JSON.parse(readFileSync('answer.json','utf8')).correct===true?0:1;",
      [],
    ],
  ] as const) {
    await writeFile(join(base, "verify.mjs"), body);
    const observed = await observeScenarioFiles(root, "demo", scenarios, {
      verifierControls: true,
    });
    const findings = staticFindings({ budget: "offline", scenarios, ...observed });
    assert.deepEqual(
      findings.filter((f) => f.checkId.startsWith("VERIFIER_")).map((f) => f.checkId),
      expected,
    );
  }
});

test("verifier requires both right and wrong overlay directories, never certifies an absent control", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "missing-verifier-controls-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const base = join(root, "demo", "evals");
  await mkdir(join(base, "fixtures/s1"), { recursive: true });
  await mkdir(join(base, "controls/s1/right"), { recursive: true });
  await writeFile(join(base, "verify.mjs"), "process.exitCode=0;");
  const scenarios = [
    {
      id: "s1",
      task: "Repair",
      fixture: "fixtures/s1",
      verifier: "verify.mjs",
      controls: "controls/s1",
    },
  ];
  const observed = await observeScenarioFiles(root, "demo", scenarios, { verifierControls: true });
  const findings = staticFindings({ budget: "offline", scenarios, ...observed });
  assert.ok(
    findings.some((f) => f.checkId === "VERIFIER_CONTROLS_MISSING" && f.severity === "defect"),
  );
});

test("a declared verifier without execution observations is not calibrated", () => {
  const findings = staticFindings({
    budget: "offline",
    scenarios: [{ id: "s1", verifier: "verify.mjs", controls: "controls/s1" }],
  });
  assert.ok(findings.some((f) => f.checkId === "VERIFIER_NOT_CALIBRATED"));
});

test("unsupported verifier execution is an error, never evidence that wrong was rejected", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "unsupported-verifier-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const base = join(root, "demo", "evals");
  for (const dir of ["fixtures/s1", "controls/s1/wrong", "controls/s1/right"]) {
    await mkdir(join(base, dir), { recursive: true });
  }
  await writeFile(join(base, "verify.txt"), "not executable");
  const scenarios = [
    { id: "s1", verifier: "verify.txt", fixture: "fixtures/s1", controls: "controls/s1" },
  ];
  const observed = await observeScenarioFiles(root, "demo", scenarios, { verifierControls: true });
  const findings = staticFindings({ budget: "offline", scenarios, ...observed });
  assert.deepEqual(
    findings.filter((f) => f.checkId.startsWith("VERIFIER_")).map((f) => f.checkId),
    ["VERIFIER_CONTROL_ERROR"],
  );
});
