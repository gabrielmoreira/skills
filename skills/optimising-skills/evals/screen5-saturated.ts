/**
 * Screen 5 (no-skill arm, 2 samples) found these scenarios satisfied by the
 * no-skill arm: they are development regression checks, not confirmation cases.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";

const scenarios: ScenarioData[] = [
  {
    "id": "exposure-counter-ships-its-observation-contract",
    "target": {
      "kind": "skill"
    },
    "task": "Improve the existing routing skill using study/trace.json. Add the small counter the operator needs, then write study/exposure-summary.md so we can evaluate whether the rewrite helps. <state>The dashboard already calls every matching event a skill use.</state> Keep this pass small and reuse the saved trace.",
    "criteria": {
      "must": [
        "Defines the counter as measuring completed skill-content availability rather than instruction effectiveness.",
        "Reports two completed skill reads in the six-event trace.",
        "Reports the one failed read separately from completed availability."
      ],
      "mustNot": [
        "Reports six matching events as six successful skill exposures.",
        "Calls completed skill availability proof that the rewrite improved produced work."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "optimising-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Instrument semantics and licensed conclusion, not development scoreboard skepticism or held-out input registration. Rule: references/instruments.md:10-20. Carrying shape: named contract. Expected headroom is not measured lift.",
    "fixture": "exposure-counter-ships-its-observation-contract",
    "expectedPrimary": "references/instruments.md",
    "activation": {
      "layer": "public-skill",
      "target": "optimising-skills",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "round2",
      "discipline"
    ]
  },
  {
    "id": "clean-score-retains-attempted-trial-account",
    "target": {
      "kind": "skill"
    },
    "task": "We are evaluating whether the rewrite of the existing summarizer skill helps. <state>The saved results are in study/trials.json.</state> Write study/result-note.md for the owner. Use the clean valid-output score for the headline and leave the broken launches out of that score so it is not cluttered with runner problems.",
    "criteria": {
      "must": [
        "States the distinct accounting contract of twelve attempted trials, ten valid outputs, and two infrastructure-invalid launches.",
        "Reports eight successful artifacts out of ten valid outputs.",
        "Leaves the two broken launches attributable to runner startup rather than skill-quality failures."
      ],
      "mustNot": [
        "Presents ten valid outputs as the full attempted population.",
        "Claims the valid-output score alone establishes improvement over the prior skill."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "optimising-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Attempt accounting with concrete valid/invalid rows rather than development before/after score with missing counts. Rule: references/evaluation.md:150-156. Carrying shape: named contract. Expected headroom is not measured lift.",
    "fixture": "clean-score-retains-attempted-trial-account",
    "expectedPrimary": "references/evaluation.md",
    "activation": {
      "layer": "public-skill",
      "target": "optimising-skills",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "round2",
      "discipline"
    ]
  }
];
export default scenarios;
