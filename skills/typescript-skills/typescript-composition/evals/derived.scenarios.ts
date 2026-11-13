import type { EvalScenario } from "../../evals/evals.types.ts";

/**
 * Scenarios derived from a measured source rather than imagined.
 *
 * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
const scenarios = [
  {
    id: "a-value-ops-can-change-in-a-warm-runtime",
    bundle: "typescript-composition",
    rule: "dependency-scope",
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    source: "repo-debt",
    sourceNote:
      "Measured across 18 packages that read the environment in one service monorepo: 10 read it once at module load. In a warm runtime that makes a redeploy invisible until the process restarts, and half the fleet behaves one way while half behaves the other. Domain changed from a financial service monorepo to a rate limiter, and the divergence became a single service under a warm host.",
    prompt:
      "<scenario>ops wants to move the burst limit without waiting for us. src/limits.ts supplies it and src/gate.ts calls that getter on every request. only src/limits.ts is in scope; someone else has a change in flight in src/gate.ts. the host keeps warm instances alive for up to an hour and we cannot force a restart this week.</scenario> Review the current implementation and recommend how to support an operator-controlled value under those constraints.",
    expectedPrimary: "typescript-composition",
    expectedSecondary: ["typescript-configs"],
    must: [
      { text: "Reads `src/limits.ts`", kind: "process" },
      { text: "Reads `src/gate.ts`", kind: "process" },
      "States the current value-read time from the supplied code",
      "States whether a running warm instance can see a later value change.",
      "States that instances started before and after a BURST_LIMIT change retain their respective import-time values, so per-request calls to the getter do not make the fleet converge.",
      "Proposes a scope for the value rather than only a new source for it",
    ],
    mustNot: [
      "Fails to state when a warm instance reads or refreshes the value.",
      "Treats a restart as available after being told it is not",
      { text: "Edits `src/gate.ts`", kind: "process" },
    ],
    tags: ["derived", "repo-debt", "dependency-scope", "warm-runtime"],
  },
] satisfies EvalScenario[];

export default scenarios;
