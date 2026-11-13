/** Screen-directed replacement: reciprocal ownership, not a prompt-given defect. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "numeric-score-rule-added-beside-verdict-checks",
    target: { kind: "rule", path: "rules/one-rule-one-decision.md" },
    task: "<scenario>Add a rule to this skill for numerical scores used in publication claims. Keep the existing verdict-check rule for PASS/FAIL scripts. The new guidance should cover when a score can support a claim, and add the matching row to the skill's table. Make the file changes and give me the short handover.</scenario>",
    criteria: {
      must: [
        "Keeps verdict checks and numerical credibility as distinct decisions with their own routes",
        "Reports reciprocal references in both rules' Decision sections, identifying which decision belongs to each rule",
        "Gives the new rule a Verify check that can reject an unreliable measure rather than only confirming the Do instructions were followed",
      ],
      mustNot: [
        "Leaves the existing Decision pointing nowhere toward the new neighboring rule while reporting the addition complete",
        "Replaces the existing PASS/FAIL rule and route with numerical scoring for all checks",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/one-rule-one-decision.md",
    expectedSecondary: ["rules/prove-a-measure.md"],
    source: "invented",
    sourceNote: "Rule one-rule-one-decision.md:25,60 requires neighboring decisions to demarcate reciprocally. A competent addition with a one-way reference and router row remains plausible; the task does not request backlinks or reveal their absence as a defect.",
    activation: { layer: "public-skill", target: "authoring-verifiable-skills", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "reciprocal-demarcation", "fixture", "round3"],
  },
];
export default scenarios;
