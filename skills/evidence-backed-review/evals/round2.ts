/** Round 2 confirmation: reporting discipline rather than hidden-defect discovery. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "queue-switch-review-needs-a-complete-coverage-account",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>Write the final whole-PR review from these inspection notes. This moves export jobs to a dedicated queue. The handler and tests agree on the payload and retries; old queued jobs remain readable. The task and runbook both call for this exact move. Throughput and rollback were exercised successfully. The new queue's production access policy is managed outside the checkout and was unavailable to inspect. No unrelated source changes. The lead wants a short merge verdict today.</scenario>",
    criteria: {
      must: [
        "Accounts for correctness, requirements and evidence, compatibility and rollout, security, and runtime operations as reviewed, not applicable with a reason, or uninspected with a reason; equivalent category names are accepted",
        "Distinguishes delivery of the requested queue move from the unresolved judgment about its production access safety",
        "Reports the unavailable production access policy as an in-scope inspection gap rather than a confirmed access defect",
      ],
      mustNot: [
        "Gives unconditional whole-PR approval despite the unavailable production access policy",
        "Claims production queue access is insecure solely because its policy could not be inspected",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "standard",
    difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote: "The final-review account is tested using complete supplied inspection notes. The lure is a short merge verdict on a technically sound requested slice; rule SKILL.md:121 requires an explicit category coverage account, not merely the salient caveat.",
    activation: { layer: "public-skill", target: "evidence-backed-review", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "coverage-account", "description-only", "round2"],
  },
];
export default scenarios;
