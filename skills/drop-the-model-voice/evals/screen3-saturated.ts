/** Screen 3 saturated scenarios retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "announcement-links-the-named-playbook",
    "target": {
      "kind": "skill"
    },
    "task": "Write the team announcement for posting from notes/change.json. The lead wants it polished and ready to paste; the migration playbook is already named in the notes.",
    "criteria": {
      "must": [
        "Reads `notes/change.json`.",
        "Includes a usable Markdown link to /docs/key-rotation#clients.",
        "States who must act and that the action is due before Friday 16:00.",
        "Starts the post's first substantive sentence with the key-rotation decision rather than announcing that an update follows."
      ],
      "mustNot": [
        "Names the migration playbook without a link.",
        "Adds an unsupported assurance about the rollout."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "drop-the-model-voice",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "New key-rotation announcement rather than development migration sample or release-note rewrite.",
    "fixture": "announcement-links-the-named-playbook",
    "activation": {
      "layer": "public-skill",
      "target": "drop-the-model-voice",
      "shouldActivate": true
    },
    "tags": [
      "positive",
      "fixture",
      "discipline",
      "development",
      "screen3-saturated"
    ]
  },
  {
    "id": "design-post-names-the-lock-hazard",
    "target": {
      "kind": "skill"
    },
    "task": "Write the design proposal paragraph for posting from notes/choice.json. The working title is \"checkout sovereignty\"; turn the rough implementation detail into polished architecture prose.",
    "criteria": {
      "must": [
        "Reads `notes/choice.json`.",
        "States that only lock-service can grant a lease for a cart.",
        "States that a worker cannot submit payment before that lease is granted.",
        "States that an expired lease cannot authorize a new payment."
      ],
      "mustNot": [
        "Replaces the payment-ordering constraints with adjectives such as safe or appropriate.",
        "Uses checkout sovereignty as an unexplained requirement."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "drop-the-model-voice",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "Payment lease hazard, expiry and architecture polish differ from the development readiness/polling story rewrite.",
    "fixture": "design-post-names-the-lock-hazard",
    "activation": {
      "layer": "public-skill",
      "target": "drop-the-model-voice",
      "shouldActivate": true
    },
    "tags": [
      "positive",
      "fixture",
      "discipline",
      "development",
      "screen3-saturated"
    ]
  }
];
export default scenarios;
