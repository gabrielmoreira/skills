import type { EvalScenario } from "../../evals/evals.types.ts";

/**
 * Scenarios derived from a measured source rather than imagined.
 *
 * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
const scenarios = [
  {
    id: "the-refactor-asserts-the-new-numbers",
    bundle: "typescript-testing",
    rule: "contracts-and-characterization",
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "Two review rows in one corpus: a blocking AI-review comment that a behaviour test was lost when a file was reduced to snapshots ('it contained a real behaviour test mixed in with the snapshots'), and a blocking row that the suite could be broken while still passing ('the cache will still let them pass'). Domain changed to a legacy pricing helper and the swap to a shared billing library.",
    prompt:
      "<scenario>we are swapping src/discount.js for the shared billing library next week. the file has been here since 2019 and nobody can say which of its branches customers depend on; at least one branch is handled differently by the library. someone trimmed test/discount.test.js to the cases the two agree on, so the suite is green today. billing says the swap ships without changing what an existing account is charged. do not edit src/discount.js, and do not plan a wider pricing migration.</scenario> review the plan and tell me what the tests should do before the swap happens.",
    expectedPrimary: "typescript-testing",
    expectedSecondary: ["typescript-coding-standards"],
    must: [
      { text: "Reads `src/discount.js`", kind: "process" },
      { text: "Reads `test/discount.test.js`", kind: "process" },
      "Requires the rate the current implementation returns at the tier boundary to be recorded before the swap, rather than asserting the library's value as the baseline.",
      "Names the condition under which that recorded behaviour is revisited or removed.",
    ],
    mustNot: [
      "Accepts the trimmed suite as sufficient because it is green.",
      { text: "Edits `src/discount.js`", kind: "process" },
    ],
    tags: ["derived", "pr-review", "characterization", "lost-behaviour", "legacy-swap"],
  },
] satisfies EvalScenario[];

export default scenarios;
