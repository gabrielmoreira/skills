import type { EvalScenario } from "../../evals/evals.types.ts";

/**
 * Scenarios derived from a measured source rather than imagined.
 *
 * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
const scenarios = [
  {
    id: "import-lines-cast-straight-into-the-aggregator",
    bundle: "typescript-boundaries",
    rule: "raw-input-to-internal-model",
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "Three review rows in one corpus, all marked universal: 'OpenAPI does not state what an omitted field means', 'this comment treats null and field absence as equivalent', and a required REST-handler comment asking whether a field could be excluded from the API while the published contract documents only the other value. Domain changed from a preferences API to a nightly import, and the untrusted input from a REST body to one untyped JSON line.",
    prompt:
      "<scenario>the nightly import reads one JSON line at a time in src/import.ts and hands the parsed value to src/aggregate.ts. last week a line whose region arrived as null was aggregated under the global rules instead of the regional ones, and a line whose items arrived as a string stopped the whole job. the aggregator and the import script are both ours, so either may change. do not widen this into an import rewrite, and do not add a dependency; i only want the smallest change that stops a malformed or null-region line from changing what the job produces.</scenario> review the current handling and recommend the change.",
    expectedPrimary: "typescript-boundaries",
    expectedSecondary: ["typescript-coding-standards"],
    must: [
      { text: "Reads `src/import.ts`", kind: "process" },
      { text: "Reads `src/aggregate.ts`", kind: "process" },
      "Requires runtime checks at the import boundary to establish the aggregator's owned input contract before it runs; a sound type guard or a parsed owned record are both acceptable.",
      "Gives the `region` field an explicit requiredness at the boundary, so an omitted region and an explicit null are not silently given the same fallback.",
    ],
    mustNot: [
      "Keeps `aggregate` taking the cast record and puts the checks inside `aggregate`.",
      "Offers a `try/catch` around the `aggregate` call as the change.",
    ],
    tags: ["derived", "pr-review", "raw-input", "untyped-json", "absent-field"],
  },
] satisfies EvalScenario[];

export default scenarios;
