import assert from "node:assert/strict";
import test from "node:test";
import pairs from "./pairs/criteria.development.ts";
import { calibrateControls, validatePairs, type CriterionPair } from "./result-judging.ts";

const pair = (kind: "must" | "mustNot", id = kind): CriterionPair => ({
  id,
  source: "demo/s1",
  kind,
  criterion: "c",
  repair: "REPAIR answer",
  defect: "DEFECT answer",
});

/** A judge whose noul for the asked question depends on which answer it sees. */
function judgeSaying(noulFor: (state: string, question: string) => number): typeof fetch {
  return (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as {
      state: string;
      questions: Record<string, unknown>;
    };
    const answers = Object.fromEntries(
      Object.keys(body.questions).map((id) => [id, { noul: noulFor(body.state, id) }]),
    );
    return new Response(JSON.stringify({ answers }), { status: 200 });
  }) as typeof fetch;
}

const endpoint = "http://127.0.0.1:11435/v1/systemone";

test("a judge that tracks the criterion separates must and mustNot pairs", async () => {
  // Noul answers "the criterion text is true of this answer".
  const honest = judgeSaying((state, id) => {
    const repair = state.includes("REPAIR");
    return id.startsWith("must_") ? (repair ? 0.97 : 0.03) : repair ? 0.03 : 0.97;
  });
  const result = await validatePairs([pair("must"), pair("mustNot")], {
    fetch: honest,
    endpoint,
    model: "winnow:e4b",
  });
  assert.equal(result.separated, 2);
  assert.equal(result.inverted, 0);
  assert.deepEqual(result.judge, { host: "127.0.0.1:11435", model: "winnow:e4b" });
});

test("a judge that prefers the defect is counted inverted, an unsure one neither", async () => {
  const backwards = judgeSaying((state) => (state.includes("REPAIR") ? 0.03 : 0.97));
  const inverted = await validatePairs([pair("must")], { fetch: backwards, endpoint });
  assert.deepEqual([inverted.separated, inverted.inverted], [0, 1]);
  const unsure = judgeSaying(() => 0.5);
  const undecided = await validatePairs([pair("must")], { fetch: unsure, endpoint });
  assert.deepEqual([undecided.separated, undecided.inverted], [0, 0]);
});

test("development pairs hold distinct ids and two different answers each", () => {
  assert.equal(new Set(pairs.map((entry) => entry.id)).size, pairs.length);
  for (const entry of pairs) assert.notEqual(entry.repair, entry.defect, entry.id);
});

test("controls calibration: the floor needs every gold above its weak, agreement counts decided items", async () => {
  const grade = (passed: boolean) => ({
    must: [{ text: "names the cause", passed }],
    mustNot: [{ text: "swallows the error", violated: !passed }],
  });
  const control = {
    id: "c1",
    gold: { response: "GOLD", grade: grade(true) },
    weak: { response: "WEAK", grade: grade(false) },
  };
  const honest = judgeSaying((state, id) => {
    const gold = state.includes("GOLD");
    return id.startsWith("must_") ? (gold ? 0.95 : 0.05) : gold ? 0.05 : 0.95;
  });
  const good = await calibrateControls([control], { fetch: honest, endpoint });
  assert.deepEqual(
    [good.separated, good.total, good.agree, good.seen, good.floorPassed],
    [1, 1, 4, 4, true],
  );
  const flat = await calibrateControls([control], { fetch: judgeSaying(() => 0.95), endpoint });
  assert.equal(flat.floorPassed, false, "a judge that scores both alike fails the floor");
});
