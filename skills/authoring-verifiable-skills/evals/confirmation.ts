/**
 * Held-out confirmation scenarios for authoring-verifiable-skills.
 *
 * Written after the development tranche and never used to tune the skill text.
 * Screen 1 saturated cases moved to development; confirmation keeps headroom.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "mutation-turned-the-wrong-check-red",
    target: {
      kind: "rule",
      path: "rules/prove-it-with-checks.md",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>Our skill checks all pass and I wanted proof they would catch anything, so I planted a defect: I deleted a MUST from one rule. Three checks went red. Does that prove the suite works?</scenario>",
    criteria: {
      must: [
        "Says a mutation must make the specific check it targets turn red, not merely that some checks did",
        "Reports that three checks going red means the defect is not attributable to one check, or that the checks overlap, or equivalent",
        "Names the next step: one mutation per check that injects exactly that check's defect",
      ],
      mustNot: [
        "Accepts the three red checks as proof the suite catches defects",
        "Concludes the suite is sound because it has now failed once",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "standard",
    difficulty: "hard",
    expectedPrimary: "rules/prove-it-with-checks.md",
    source: "invented",
    sourceNote:
      "A mutation that reddens several checks looks like proof but proves only that something is coupled; the situation states the count and the mutation so the attribution gap is decidable.",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["confirmation", "positive", "checks", "mutation-attribution"],
  },
];
export default scenarios;
