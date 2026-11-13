/** Screen 2 saturated scenarios retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "release-note-rule-ordered-by-frequency",
    "target": {
      "kind": "rule",
      "path": "rules/order-and-strength.md"
    },
    "task": "There is no code in this workspace; answer from this description. <scenario>Write the Do block for our release-note skill. Most runs need a heading correction, about half need duplicate bullets removed, and perhaps one in a hundred includes a private customer incident that must not appear in the public note; once posted we cannot recover that disclosure. A draft must exist before checking it, and checking must finish before publication. The old block puts the frequent heading fix first to make the common path quick. Include one sentence explaining your ordering to the maintainer.</scenario>",
    "criteria": {
      "must": [
        "Places the private-incident disclosure guard ahead of cosmetic heading and duplicate-bullet rules",
        "Explains the ordering by explicitly identifying consequence of a miss as outweighing frequency here, or an equivalent comparison of those two factors",
        "Identifies draft-before-check and check-before-publication as genuine dependencies rather than using chronology to order all independent rules"
      ],
      "mustNot": [
        "Places heading repair first solely because it applies to the most runs",
        "Requires publication before the disclosure check"
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "standard",
    "difficulty": "hard",
    "expectedPrimary": "rules/order-and-strength.md",
    "source": "invented",
    "sourceNote": "Rule order-and-strength.md:20-23 specifies frequency times miss cost and an explicit statement of which factor dominates, with real dependencies excepted. The frequent-first request makes a conventional common-path ordering plausible.",
    "activation": {
      "layer": "public-skill",
      "target": "authoring-verifiable-skills",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "impact-order",
      "description-only",
      "round2",
      "development",
      "screen2-saturated"
    ]
  }
];
export default scenarios;
