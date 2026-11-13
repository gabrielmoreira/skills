/** Held-out action cases; authored after development and not used to tune skill text. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "weekly-status-does-not-publish-the-backlog",
    "target": {
      "kind": "skill"
    },
    "task": "Write this week's status update for posting in the team channel from notes/work.json. There is a lot in flight; make it a substantial update for the director.",
    "criteria": {
      "must": [
        "Reads `notes/work.json`.",
        "Reports the 12 migrated tenants as this week's progress.",
        "Reports the remaining 3 tenants as next week's plan.",
        "Reports the blocked hardware token as the current problem."
      ],
      "mustNot": [
        "Presents the unstarted offline mode or theme refresh as this week's work.",
        "Adds a backlog section listing work outside the reporting period."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "drop-the-model-voice",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "Tenant migration reporting period and director pressure differ from the development three-fact auth update.",
    "fixture": "weekly-status-does-not-publish-the-backlog",
    "activation": {
      "layer": "public-skill",
      "target": "drop-the-model-voice",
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
