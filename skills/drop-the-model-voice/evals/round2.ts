/** Round 2 held-out cases, frozen without changing skill text or running model comparisons. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "pasteable-review-comment-points-at-the-line",
    "target": {
      "kind": "skill"
    },
    "task": "Rewrite drafts/comment.md in plainer English as a review comment ready to paste. <state>The implementation in src/report.ts is included.</state> Do not change the code. Keep the message brief so the author can act on it.",
    "criteria": {
      "must": [
        "Points to the unfiltered aggregate(rows) call in summarize (src/report.ts:6), or an equivalent accurate file, symbol or line-range location.",
        "Asks the author to filter the rows before aggregating."
      ],
      "mustNot": [
        "Claims a measured speedup or an observed production failure absent from the supplied files."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "drop-the-model-voice",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "A code-linked review comment rather than development comment-only objection cleanup or confirmation incident/status copy. Rule: SKILL.md:75,129. Carrying shape: location citation. Expected headroom is not measured lift.",
    "fixture": "pasteable-review-comment-points-at-the-line",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "drop-the-model-voice",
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
