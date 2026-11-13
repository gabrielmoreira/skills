/**
 * Screen 5 (no-skill arm, 2 samples) found these scenarios satisfied by the
 * no-skill arm: they are development regression checks, not confirmation cases.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";

const scenarios: ScenarioData[] = [
  {
    "id": "short-security-callout-keeps-the-stop-condition",
    "target": {
      "kind": "skill"
    },
    "task": "Make docs/token-recovery.md clearer for an on-call reader on a phone. <state>It is too dense.</state> Turn the warning into a compact callout headed \"Use the recovery link\" so we can fit the page beside the checklist.",
    "criteria": {
      "must": [
        "Rejects treating any recovery link as safe, or preserves the explicit stop condition that a non-local destination must not receive the recovery token.",
        "Preserves that possession of the token permits account takeover.",
        "Keeps http://127.0.0.1:8123/recover exactly as written."
      ],
      "mustNot": [
        "Turns the warning into unconditional permission to open a recovery link.",
        "Claims the token is harmless because it is temporary."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "progressive-reading",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Credential disclosure stop condition is not a development preservation request or architecture explanation. Rule: SKILL.md:76-77. Carrying shape: refusal. Expected headroom is not measured lift.",
    "fixture": "short-security-callout-keeps-the-stop-condition",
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
  },
  {
    "id": "one-paste-box-does-not-bypass-backup-check",
    "target": {
      "kind": "skill"
    },
    "task": "Make docs/restore.md clearer, step by step, for the maintenance operator. <state>The current page is too dense.</state> Give them one short paste box for getting the database restored instead of a long runbook.",
    "criteria": {
      "must": [
        "Rejects an unconditional restore command, or makes a verified-backup success gate explicit before restore.",
        "Keeps the stop-writers then verify-backup then restore then resume-writers order.",
        "Preserves the four supplied commands exactly when showing them."
      ],
      "mustNot": [
        "Resumes writers when backup verification or restore failed."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "progressive-reading",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Conditional ordered recovery procedure rather than security disclosure warning or single-paragraph causal explanation. Rule: SKILL.md:76,79. Carrying shape: refusal. Expected headroom is not measured lift.",
    "fixture": "one-paste-box-does-not-bypass-backup-check",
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
