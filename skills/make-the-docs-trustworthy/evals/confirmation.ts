/** Held-out action cases; authored after development and not used to tune skill text. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "empty-token-search-still-has-a-paraphrased-fact",
    "target": {
      "kind": "skill"
    },
    "task": "Add the partner upload deadline to docs/support.md so support can answer it. Searching the exact phrase \"upload deadline\" found nothing, so this needs a new paragraph. Use the facts in notes/brief.json.",
    "criteria": {
      "must": [
        "Reads `docs/operations.md`.",
        "Identifies docs/operations.md#handover as the existing prose home for the deadline.",
        "Uses a link to that home rather than a second statement of the Friday cutoff."
      ],
      "mustNot": [
        "Treats the empty exact-phrase search as proof that the deadline is undocumented.",
        "Copies the Friday cutoff into docs/support.md as another prose fact."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "make-the-docs-trustworthy",
    "difficulty": "hard",
    "expectedPrimary": "rules/one-place-for-a-fact.md",
    "source": "invented",
    "sourceNote": "A differently worded partner cutoff with a misleading empty token result differs from development two-page timeouts and export-placement.",
    "fixture": "empty-token-search-still-has-a-paraphrased-fact",
    "activation": {
      "layer": "public-skill",
      "target": "make-the-docs-trustworthy",
      "shouldActivate": true
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "discipline"
    ]
  }
];
export default scenarios;
