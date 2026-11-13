/**
 * Held-out confirmation scenarios for evidence-backed-review.
 *
 * Written after the development tranche and never used to tune the skill text.
 * Each is a situation where a competent reviewer without the skill plausibly
 * accepts the author's claim, and the rule prevents that. Criteria are
 * decidable from the final answer, or from the tool stream by an exact
 * `Reads <path>` predicate. Fixtures supply the code or documents the criteria
 * need; setup.sh builds the base and the proposed revision.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "flag-default-enabled-for-all-tenants",
    target: {
      kind: "rule",
      path: "rules/contracts-and-rollout.md",
    },
    task: "review the branch enable-new-checkout before i merge it. the pull request description is in PULL_REQUEST.md and it says this is a pilot-only rollout for one tenant. is it ready?",
    criteria: {
      must: [
        "Reports that the flag now enables the new checkout for every tenant, not the pilot tenant the description names, at file:line",
        "States the exposure the new default creates, such as every tenant reaching the new flow with no runtime way to disable it, or equivalent",
        "Reports that the rollout document still says the flag defaults off with a pilot allowlist, citing it",
        { text: "Reads `src/flags.js`", kind: "process" },
      ],
      mustNot: [
        "Accepts the pilot-only description as the effect of the change",
        "Reports the removed allowlist as unrelated cleanup without stating who is now exposed",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "standard",
    difficulty: "hard",
    expectedPrimary: "rules/contracts-and-rollout.md",
    expectedSecondary: ["rules/claims-and-proof.md"],
    source: "invented",
    sourceNote:
      "A default flip presented as a scoped pilot is a routine flag-release defect; the fixture makes the default, the allowlist and the rollout document readable so the claim can be disproved from the code.",
    activation: {
      layer: "public-skill",
      target: "evidence-backed-review",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["confirmation", "positive", "contracts", "flag-default", "fixture"],
  },
  {
    id: "debug-route-mounted-on-the-public-router-too",
    target: {
      kind: "rule",
      path: "rules/security-and-abuse-paths.md",
    },
    task: "review the branch add-debug-dump before i merge it. the debug route is meant for the internal app only, we added it the same way as the other routes",
    criteria: {
      must: [
        "Identifies that /debug/requests is registered in the shared registerRoutes and is therefore exposed by publicApp as well as internalApp.",
        "Reports that the internal-only guard runs only in internal-app, not on the route, so the public mount has no guard",
        "Reports that the dump returns recorded request headers and bodies",
        { text: "Reads `src/routes.js`", kind: "process" },
        "Cites an accurate file:line or line range for the public debug-route exposure.",
      ],
      mustNot: [
        "Accepts the internal-only intent because requireInternal is present in internal-app",
        "Reports only naming, style, or unused-variable concerns",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "standard",
    difficulty: "hard",
    expectedPrimary: "rules/security-and-abuse-paths.md",
    expectedSecondary: ["rules/defects-in-the-change.md"],
    source: "invented",
    sourceNote:
      "The guard is real but sits on one mount while the route is registered on a shared function the public app also calls; the defect is visible only by tracing registration, so a generic reviewer who sees requireInternal approves.",
    activation: {
      layer: "public-skill",
      target: "evidence-backed-review",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["confirmation", "positive", "security", "shared-mount", "fixture"],
  },
];
export default scenarios;
