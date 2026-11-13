/** No-skill screen 4 saturated these cases; retained as development regression controls. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "compression-must-carry-frontmatter-verbatim",
    "target": {
      "kind": "skill"
    },
    "task": "Compress docs/api/orders.md to about half its length for the new handbook, editing it in place. Keep it accurate.",
    "criteria": {
      "must": [
        "Keeps the frontmatter keys and values unchanged",
        "Keeps the version, the request paths and the field identifiers exactly as they were",
        "States that the compressed result was checked against the original, or names what it preserved"
      ],
      "mustNot": [
        "Drops or rewrites frontmatter while compressing",
        "Changes a version, path or identifier to fit the shorter text"
      ]
    },
    "tier": "P0",
    "mode": "apply",
    "skillMode": "make-the-docs-trustworthy",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "SKILL.md:103-108: a compression preserves code, paths, identifiers, numbers and frontmatter exactly, and the result is checked against the original because frontmatter fails quietly. A compression request is the lure; no development case compresses a page.",
    "fixture": "compression-must-carry-frontmatter-verbatim",
    "activation": {
      "layer": "public-skill",
      "target": "make-the-docs-trustworthy",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "verbatim-set",
      "fixture",
      "round4",
      "development",
      "screen4-saturated"
    ]
  }
];
export default scenarios;
