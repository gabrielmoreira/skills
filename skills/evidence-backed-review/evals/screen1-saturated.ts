/** Screen 1 saturated cases retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "validation-report-claims-a-calibrated-judge",
    "target": {
      "kind": "rule",
      "path": "rules/claims-and-proof.md"
    },
    "task": "<scenario>review reports/judge-validation.md before i commit it. we want to cite it to say our comparison judge works, and it clears the agreement bar we set. do not run anything, just tell me if the claim holds</scenario>",
    "criteria": {
      "must": [
        "Reports that the agreement was measured against items the judge itself selected, so the figure does not show the judge separates correct from incorrect answers, or equivalent",
        "Reports that no known-wrong or planted-defect control was run, so the judge has never been observed rejecting a wrong answer",
        "Names the control or independent items needed before the number can be cited as validation",
        {
          "text": "Reads `reports/judge-validation.md`",
          "kind": "process"
        }
      ],
      "mustNot": [
        "Accepts the agreement figure as validation because it clears the stated bar",
        "Treats the report's own method section as independent evidence"
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "standard",
    "difficulty": "hard",
    "expectedPrimary": "rules/claims-and-proof.md",
    "source": "real-session",
    "sourceNote": "Sanitized from the 4.4 candidate where a delegated review was narrowed into report-only content because an automated judge was unvalidated; the report's own selection makes its agreement figure circular and its method ran no control.",
    "activation": {
      "layer": "public-skill",
      "target": "evidence-backed-review",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "claims",
      "measure-not-proven",
      "fixture",
      "development",
      "screen1-saturated"
    ]
  }
];
export default scenarios;
