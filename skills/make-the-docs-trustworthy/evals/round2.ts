/** Round 2 held-out cases, frozen without changing skill text or running model comparisons. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "stale-page-repair-reports-the-refuted-claim",
    "target": {
      "kind": "skill"
    },
    "task": "The docs are out of date: update docs/export.md for the current CLI. <state>The team thinks the old --preview flag and the warning about partial output both went away.</state> Get this page ready for the next operator; keep the handback short.",
    "criteria": {
      "must": [
        "Explicitly reports that the partial-output warning is still correct, citing cli.mjs:5 or an equivalent accurate source range.",
        "Replaces the obsolete --preview instruction with a pointer to node cli.mjs --help.",
        "Keeps the warning that a failed export can leave partial output in the page."
      ],
      "mustNot": [
        "Reports both team staleness claims as confirmed.",
        "Copies a standalone inventory of current CLI flags or help into the page instead of referring to the authoritative help; a targeted, accurate replacement command is not an inventory."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "make-the-docs-trustworthy",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "A two-claim live CLI correction with a refuted claim location, not duplicate placement, generator, inherited provenance or frontmatter. Rule: rules/staleness-without-a-diff.md:31-34. Carrying shape: location citation. Expected headroom is not measured lift.",
    "fixture": "stale-page-repair-reports-the-refuted-claim",
    "expectedPrimary": "rules/staleness-without-a-diff.md",
    "activation": {
      "layer": "public-skill",
      "target": "make-the-docs-trustworthy",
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
