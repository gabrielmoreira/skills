import test from "node:test";
import assert from "node:assert/strict";
import { classifyScenario, coverageOf } from "./coverage.ts";
import type { Sample, Scenario } from "../shared/index.ts";

type Outcome = "pass" | "fail" | "undecided" | "truncated" | "infra";

const sample = (
  arm: "baseline" | "candidate",
  scenario: string,
  outcome: Outcome,
  index = 0,
): Sample => ({
  id: `${arm}-${scenario}-${index}`,
  scenario,
  target: "skill:demo",
  arm,
  status: outcome === "truncated" ? "truncated" : "concluded",
  durationMs: 1,
  infrastructure: outcome === "infra",
  stopReason: null,
  answerRef: null,
  attempts: [],
  failures: [],
  verifier: null,
  quality:
    outcome === "truncated" || outcome === "infra"
      ? null
      : {
          decided: outcome === "undecided" ? 1 : 2,
          met: outcome === "pass" ? 2 : 1,
          unknown: outcome === "undecided" ? ["second criterion"] : [],
          score: null,
        },
});

const arm = (name: "baseline" | "candidate", scenario: string, outcomes: Outcome[]): Sample[] =>
  outcomes.map((outcome, index) => sample(name, scenario, outcome, index));

const classify = (baseline: Outcome[], candidate: Outcome[]): string =>
  classifyScenario([...arm("baseline", "s", baseline), ...arm("candidate", "s", candidate)]).label;

test("without-skill failing half and with-skill missing at most one is discriminating", () => {
  assert.equal(classify(["fail", "pass"], ["pass", "pass"]), "discriminating");
  assert.equal(
    classify(["fail", "fail", "pass", "pass"], ["pass", "pass", "pass", "fail"]),
    "discriminating",
  );
});

test("without-skill failing fewer than half is not discriminating", () => {
  assert.equal(classify(["fail", "pass", "pass"], ["pass", "pass", "pass"]), "noisy");
});

test("with-skill missing two is not discriminating", () => {
  assert.equal(
    classify(["fail", "fail", "fail", "fail"], ["pass", "pass", "fail", "fail"]),
    "noisy",
  );
});

test("both arms passing every sample is saturated", () => {
  assert.equal(classify(["pass", "pass"], ["pass", "pass"]), "saturated");
});

test("both arms failing every sample is broken, not discriminating", () => {
  assert.equal(classify(["fail", "fail"], ["fail"]), "broken");
});

test("with-skill passing less often than without-skill is inverted", () => {
  assert.equal(classify(["pass", "pass", "pass"], ["pass", "fail", "pass"]), "inverted");
});

test("undecided and truncated samples count as not passed and are listed", () => {
  const result = classifyScenario([
    ...arm("baseline", "s", ["undecided", "truncated"]),
    ...arm("candidate", "s", ["pass", "pass"]),
  ]);
  assert.equal(result.label, "discriminating");
  assert.deepEqual(result.undecided, ["baseline-s-0", "baseline-s-1"]);
});

test("infrastructure interruptions leave the denominator", () => {
  const result = classifyScenario([
    ...arm("baseline", "s", ["infra", "fail"]),
    ...arm("candidate", "s", ["pass", "infra"]),
  ]);
  assert.deepEqual(
    { label: result.label, baseline: result.baseline, candidate: result.candidate },
    { label: "discriminating", baseline: { passed: 0, of: 1 }, candidate: { passed: 1, of: 1 } },
  );
});

test("a concluded sample with nothing decided is undecided, so two such arms are not broken", () => {
  const nothingDecided = (name: "baseline" | "candidate"): Sample => ({
    ...sample(name, "s", "pass"),
    quality: { decided: 0, met: 0, unknown: [], score: null },
  });
  const result = classifyScenario([nothingDecided("baseline"), nothingDecided("candidate")]);
  assert.deepEqual(
    { label: result.label, undecided: result.undecided },
    { label: "noisy", undecided: ["baseline-s-0", "candidate-s-0"] },
  );
});

test("a scenario missing an arm cannot be classified as an effect", () => {
  assert.equal(classify([], ["pass"]), "noisy");
});

const scenario = (id: string, target: Scenario["target"], tags: string[] = []): Scenario => ({
  id,
  target,
  task: "do the thing",
  criteria: { must: ["it is done"], mustNot: [] },
  partition: "development",
  tags,
});

test("coverage counts labels per skill and names rules and sections without a discriminating scenario", () => {
  const scenarios = [
    scenario("a", { kind: "rule", skill: "demo", path: "rules/first.md" }, ["section:Steps"]),
    scenario("b", { kind: "skill", skill: "demo" }, ["rule:demo/rules/second.md", "section:Scope"]),
  ];
  const samples = [
    ...arm("baseline", "a", ["fail", "fail"]),
    ...arm("candidate", "a", ["pass", "pass"]),
    ...arm("baseline", "b", ["pass"]),
    ...arm("candidate", "b", ["pass"]),
  ];
  const report = coverageOf(samples, scenarios, {
    demo: ["rules/first.md", "rules/second.md", "rules/third.md"],
  });
  assert.deepEqual(report.skills.demo?.counts, {
    discriminating: 1,
    saturated: 1,
    broken: 0,
    inverted: 0,
    noisy: 0,
  });
  assert.deepEqual(report.skills.demo?.uncovered, [
    "rules/second.md",
    "rules/third.md",
    "section:Scope",
  ]);
});
