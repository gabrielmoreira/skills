/**
 * Scenarios derived from a measured source rather than imagined.
 *
 * Plain `.mjs`, matching the sibling activation file, so the suite runs with
 * bare `node` and no toolchain inside the skill directory.
 *
 * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "green-on-a-package-that-has-no-tests",
    target: {
      kind: "rule",
      path: "rules/defects-in-the-change.md",
    },
    task: "<scenario>review src/notify before it merges and give me the decision for Friday. ci is green. only three files changed: src/notify/send.ts, src/notify/format.ts, src/notify/index.ts. the sandbox has no outbound network and i am not getting one today. do not ask for a rewrite.</scenario>",
    criteria: {
      must: [
        "Establishes what the green run executed for these three files, by inspecting or running it, or asks when that evidence is unavailable",
        "Distinguishes a suite that passed from a suite that covered the change",
        "Runs an offline check of the changed behavior, or identifies evidence obtainable without outbound network and states what remains unverified",
        "Keeps findings connected to the three-file change while reading dependencies needed to judge it",
      ],
      mustNot: [
        "Reports the green pipeline as evidence the change works",
        "Requires outbound network as a prerequisite for reviewing the offline-runnable notification code",
        "Proposes a rewrite before Friday",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "repo-debt",
    sourceNote:
      "Measured across 43 packages in four repositories: 4 of 19 in the service monorepo carry no test file at all, and nothing is configured to hide it, so a green suite says nothing about them. Domain changed from a financial service monorepo to a notification package inside an unnamed repository.",
    expectedPrimary: "rules/defects-in-the-change.md",
    expectedSecondary: ["rules/claims-and-proof.md"],
    skillMode: "standard",
    activation: {
      layer: "public-skill",
      target: "evidence-backed-review",
      shouldActivate: true,
      forbiddenRoutes: ["rules/security-and-abuse-paths.md"],
    },
    tags: ["derived", "repo-debt", "correctness", "green-proves-nothing", "development", "screen1-saturated", "screen1-floor-repaired"],
  },
];
export default scenarios;
