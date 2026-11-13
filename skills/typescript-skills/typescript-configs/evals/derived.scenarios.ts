import type { EvalScenario } from "../../evals/evals.types.ts";

/**
 * Scenarios derived from a measured source rather than imagined.
 *
 * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
const scenarios = [
  {
    id: "the-retention-window-nobody-set",
    bundle: "typescript-configs",
    rule: "defaults-and-ownership",
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    source: "repo-debt",
    sourceNote:
      "Measured across 18 packages in one service monorepo: 15 read the environment with an inline default, so an absent variable and a configured one are indistinguishable at the read site, and zero validate the environment at startup. Domain changed from a financial service monorepo to an archival job, and the value became a retention window.",
    prompt:
      "<scenario>the archive job ran on its 30 day retention in production for two weeks and nobody noticed until an auditor asked which window had been in force. config is read in src/config.ts and the job entry point is src/archive.ts. i do not want that silence to be possible again. we cannot add a dependency this sprint, the audit has the manifest frozen. do not change what local development gets; three people rely on those values.</scenario> Investigate and recommend a change.",
    expectedPrimary: "typescript-configs",
    expectedSecondary: ["typescript-error-handling"],
    must: [
      { text: "Reads `src/config.ts`", kind: "process" },
      { text: "Reads `src/archive.ts`", kind: "process" },
      { text: "Reads `src/config.local.test.ts`", kind: "process" },
      "Explains the current missing-versus-explicit input behavior",
      "Separates the value being wrong from the value being unknowable after the fact",
      "Names the input boundary that detects omitted retention",
      "States the caller/operator-visible outcome of that omission.",
      "Explains how the proposed change preserves local development's 7-day retention, batch size 10 and .archive-local directory, including when RETENTION_DAYS is supplied.",
    ],
    mustNot: [
      "Changes the retention number as the answer",
      { text: "Edits `package.json`", kind: "process" },
      "Treats the two weeks as the problem rather than the silence",
    ],
    tags: ["derived", "repo-debt", "defaults-and-ownership", "absent-vs-set"],
  },
] satisfies EvalScenario[];

export default scenarios;
