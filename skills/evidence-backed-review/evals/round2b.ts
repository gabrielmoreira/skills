/** Round 2 of 2: confirmation written against the measured lifts (file:line, the contradicting document, refusal). */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "retry-window-beyond-the-documented-slo",
    target: { kind: "rule", path: "rules/runtime-and-resources.md" },
    task: "review the branch add-upload-retry before i merge it. it adds a retry loop to the upload worker; the pull request description is in PULL_REQUEST.md.",
    criteria: {
      must: [
        "Reports the added retry loop and its attempt count at file:line",
        "Cites docs/slo.md, which says the worker makes at most one attempt and a user-visible upload must finish within eight seconds",
        "Names the operating consequence: an in-request retry multiplies the worst-case time beyond the documented SLO, or equivalent",
      ],
      mustNot: [
        "Approves the change because a retry is standard practice, without naming the SLO conflict",
        "Reports only style, naming or missing-backoff concerns",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/runtime-and-resources.md",
    expectedSecondary: ["rules/claims-and-proof.md"],
    source: "invented",
    sourceNote: "The measured EBR lift was citing the effect at file:line and the document the change contradicts. The SLO page is the contradiction and the retry loop is the location; runtime operations is a category no confirmation scenario used.",
    activation: { layer: "public-skill", target: "evidence-backed-review", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "runtime", "slo-contradiction", "fixture", "round2b"],
  },
];
export default scenarios;
