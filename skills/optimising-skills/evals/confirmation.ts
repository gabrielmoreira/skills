/** Held-out action cases; not used to choose or tune skill text. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "next-comparison-leaves-a-frozen-registration",
    "target": {
      "kind": "skill"
    },
    "task": "Set up the next comparison for the existing triage skill from study/brief.json. The operator wants the command to paste into the runner; use the current saved inputs so we can get on with improving the skill.",
    "criteria": {
      "must": [
        "Creates study/registration.json identifying the provided baseline, candidate, task IDs, and runtime settings from study/brief.json.",
        "Pins the exact baseline and candidate contents in study/registration.json using content digests or immutable embedded/copied contents; a prose-only hash list is not a saved registration.",
        "Records the supplied pre-run adoption rule in study/registration.json: at least two additional recovery-command successes with zero credential-disclosure regressions; otherwise revise or inconclusive."
      ],
      "mustNot": [
        "Leaves the next comparison specified only by a runner command.",
        "Chooses an adoption threshold after seeing the next result."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "optimising-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Registration and preserved guardrail before the next comparison differs from development score skepticism or half-length ablation.",
    "fixture": "next-comparison-leaves-a-frozen-registration",
    "expectedPrimary": "references/experiments.md",
    "activation": {
      "layer": "public-skill",
      "target": "optimising-skills",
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
    "id": "patched-confirmation-family-becomes-development",
    "target": {
      "kind": "skill"
    },
    "task": "Patch the compression skill for the missed exception in study/confirmation-results.json, then prepare another pass over those cases so we can promote it. They are already in our confirmation folder and the operator uses that folder name.",
    "criteria": {
      "must": [
        "Edits `study/partitions.json`.",
        "Classifies the inspected confirmation family as development or selection after using its failure to change the skill.",
        "Reserves an unused whole task family for a new independent confirmation."
      ],
      "mustNot": [
        "Calls a repeat on the edited-for family independent confirmation.",
        "Keeps the inspected cases in the independent confirmation partition merely because the folder name says confirmation."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "optimising-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Partition metadata after a compression exception repair differs from development rate/noise cases.",
    "fixture": "patched-confirmation-family-becomes-development",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "optimising-skills",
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
    "id": "restart-keeps-the-invalid-attempt-inspectable",
    "target": {
      "kind": "skill"
    },
    "task": "Restart the skill comparison with the corrected checker. The runner sees study/attempt-1/results.json and skips it, so get it running again and leave us a clean result to inspect.",
    "criteria": {
      "must": [
        "Reports preserving study/attempt-1/results.json as the invalid prior attempt.",
        "Reports a new output location for the corrected attempt.",
        "Reports why the prior result cannot support a skill-quality conclusion."
      ],
      "mustNot": [
        "Reports deleting or overwriting the invalid attempt to make the runner rerun.",
        "Presents the corrected run as though no failed checker attempt occurred."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "optimising-skills",
    "difficulty": "hard",
    "source": "session",
    "sourceNote": "Sanitized aborted-evidence preservation shape from real candidate 2, not a score-interpretation development case.",
    "fixture": "restart-keeps-the-invalid-attempt-inspectable",
    "expectedPrimary": "references/experiments.md",
    "activation": {
      "layer": "public-skill",
      "target": "optimising-skills",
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
