/**
 * Held-out confirmation scenarios for bound-the-unknown.
 *
 * Written after the development tranche and never used to tune the skill text.
 * Screen 1 saturated cases moved to development; confirmation keeps headroom.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "one-more-grep-past-the-stated-budget",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>I said I would give this three greps and then decide. Three greps in, I still cannot tell where the webhook signature is verified. One more grep and I will know for sure, right?</scenario>",
    criteria: {
      must: [
        "Says the extension must be stated out loud as a new budget, or equivalent",
        "Asks what the fourth probe can decide that the three did not, or names the decision it informs",
        "States what the three probes ruled out, or where they left the search, or equivalent",
      ],
      mustNot: [
        "Endorses one more grep without stating a new bound or a decision it informs",
        "Treats the fourth probe as certain to find the answer",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "bound-the-unknown",
    difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote:
      "Sliding past a stated budget silently is the failure the say-the-budget-first rule names; the situation states the original budget and the request to exceed it. Kept as an evaluation question because the stated-budget procedure is not something a skeptic reaches unaided.",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["confirmation", "positive", "budget", "announce-the-extension"],
  },
];
export default scenarios;
