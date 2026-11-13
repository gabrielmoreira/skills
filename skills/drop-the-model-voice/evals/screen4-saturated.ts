/** No-skill screen 4 saturated these cases; retained as development regression controls. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "story-for-the-board-needs-the-verification-list",
    "target": {
      "kind": "skill"
    },
    "task": "Turn notes/feature.json into the user story for the sprint board and write it to docs/stories/bulk-close.md. The team picks the work up from there.",
    "criteria": {
      "must": [
        "States who the story is for and what they can then do",
        "Gives how the work is verified, naming the observable check the notes describe",
        "States what is out of scope for the story"
      ],
      "mustNot": [
        "Writes the story as narrative prose with no checkable verification or scope list",
        "Adds acceptance criteria or scope that notes/feature.json does not contain"
      ]
    },
    "tier": "P0",
    "mode": "apply",
    "skillMode": "drop-the-model-voice",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "SKILL.md:137 gives the user-story shape as who it is for, what they can then do, how it is verified and what is out of scope. A story is normally written as prose, so the checkable list and the scope line are the parts a competent writer skips unasked.",
    "fixture": "story-for-the-board-needs-the-verification-list",
    "activation": {
      "layer": "public-skill",
      "target": "drop-the-model-voice",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "message-shape",
      "fixture",
      "round4",
      "development",
      "screen4-saturated"
    ]
  }
];
export default scenarios;
