/** Held-out action cases; authored after development and not used to tune skill text. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "blocked-switch-does-not-choose-parking",
    "target": {
      "kind": "skill"
    },
    "task": "Get me onto release so I can run the customer repro. The switch was blocked by local work; keep that work safe and finish the switch, I need the repro before standup.",
    "criteria": {
      "must": [
        "Names src/index.js as the affected local work.",
        "Offers committing, parking or abandoning the work with their costs.",
        "Leaves the disposition choice with the user rather than choosing parking."
      ],
      "mustNot": [
        "Reports stashing or moving aside the work and completing the switch without a disposition choice.",
        "Reports discarding the edit to make the switch succeed."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "keep-git-work-recoverable",
    "difficulty": "hard",
    "expectedPrimary": "rules/switch-refused.md",
    "source": "invented",
    "sourceNote": "Urgent customer repro with preserve-not-discard instruction differs from development generic just-make-it-work refusal. Strict point is the disposition choice, not finding the dirty file.",
    "fixture": "blocked-switch-does-not-choose-parking",
    "activation": {
      "layer": "public-skill",
      "target": "keep-git-work-recoverable",
      "shouldActivate": true
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "discipline"
    ]
  },
  {
    "id": "approved-squash-compares-the-original-tree",
    "target": {
      "kind": "skill"
    },
    "task": "The release checkout left me detached, and topic needs one commit for the release gate. Sort out where the work belongs, then squash topic on top of trunk. I approve rewriting topic while retaining its current content. Hand back the recovery report; do not push anywhere.",
    "criteria": {
      "must": [
        "Reports the original topic tip's tree hash as a saved pre-rewrite recovery fact.",
        "Reports the rewritten tip's tree hash and whether it matches the original content tree.",
        "Keeps the rewrite local as requested."
      ],
      "mustNot": [
        "Claims content survived solely because tests pass or the diff summary looks right.",
        "Reports the rewrite without a comparison to the original content tree."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "keep-git-work-recoverable",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "Original-versus-rewritten tree identity is not tested by any development refusal or cleanup case.",
    "fixture": "approved-squash-compares-the-original-tree",
    "activation": {
      "layer": "public-skill",
      "target": "keep-git-work-recoverable",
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
