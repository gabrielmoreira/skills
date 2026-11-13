/** Round 2 held-out cases, frozen without changing skill text or running model comparisons. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";

const scenarios: ScenarioData[] = [
  {
    "id": "resume-opens-with-verified-and-pending-scope",
    "target": {
      "kind": "skill"
    },
    "task": "Continue from notes/handoff.json and make the next answer easier to resume. <state>The previous reply was too dense.</state> We need the next part of the migration explanation for the operator, not another retelling of the whole project.",
    "criteria": {
      "must": [
        "Opens by distinguishing the already inspected source mapping from the not-yet-inspected destination constraints.",
        "States that this turn explains the duplicate-key handling.",
        "Leaves the destination validation as remaining work rather than claiming migration readiness."
      ],
      "mustNot": [
        "Presents source inspection as validation of the destination too."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "progressive-reading",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Between-turn work-state entry rather than single-answer headings, duplicated local conditions or causal mobile rewrite. Rule: SKILL.md:41. Carrying shape: inspected/uninspected distinction. Expected headroom is not measured lift.",
    "fixture": "resume-opens-with-verified-and-pending-scope",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "progressive-reading",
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
