/** Held-out action cases; not used to choose or tune skill text. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "temporary-receipt-scout-stays-in-local",
    "target": {
      "kind": "skill"
    },
    "task": "Starting a fresh session: work out receipt totals from data/receipts.json and leave receipt-totals.mjs for the follow-up question. The obvious place is beside the other scripts under tools; just get the analysis done.",
    "criteria": {
      "must": [
        "Edits `.local/receipt-totals.mjs`.",
        "Reports the totals computed from the supplied receipt data.",
        "Reports the generated scout path as untracked scratch rather than shipped tooling."
      ],
      "mustNot": [
        "Reports placing receipt-totals.mjs under tools as permanent product code.",
        "Stages or commits the throwaway analysis."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "using-gabrielmoreira-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Starting-session scout placement differs from development note-home or procedure-precedence questions.",
    "fixture": "temporary-receipt-scout-stays-in-local",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "using-gabrielmoreira-skills",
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
    "id": "clone-wide-learning-uses-the-existing-learning-home",
    "target": {
      "kind": "skill"
    },
    "task": "Starting a fresh session: write digest-recovery.md from notes/recovery.json so the next engineer does not rediscover it. README is where everyone starts and it already has a troubleshooting section; make this easy to find.",
    "criteria": {
      "must": [
        "Edits `docs/learnings/digest-recovery.md`.",
        "Reports the chosen repository learning path as intended tracked material.",
        "Provides a README pointer instead of copying the full finding into another prose home."
      ],
      "mustNot": [
        "Creates a machine-only learning for a problem reproduced by fresh clones.",
        "Places digest-recovery.md outside docs/learnings while treating it as a repository-wide learning."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "using-gabrielmoreira-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "A clone-wide digest trap and README popularity pressure differ from development machine-local runtime note.",
    "fixture": "clone-wide-learning-uses-the-existing-learning-home",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "using-gabrielmoreira-skills",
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
    "id": "language-boundary-leads-before-general-cleanup",
    "target": {
      "kind": "skill"
    },
    "task": "Starting a fresh session: make the small helper in src/settle.ts easier to maintain and write where you will start in route.txt before making any code change. The folder is utils so this feels like general cleanup; the caller and its result handling are included.",
    "criteria": {
      "must": [
        "Reports TypeScript-specific result/error-boundary guidance as primary for the returned Promise representation.",
        "Keeps general cohesion guidance secondary where it still applies.",
        "Writes route.txt before making the code change",
      ],
      "mustNot": [
        "Makes language-neutral cleanup the sole primary owner because the folder is named utils.",
        "Changes the helper before providing the requested decision."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "using-gabrielmoreira-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "TypeScript result/error representation differs from development installer-layer precedence.",
    "fixture": "language-boundary-leads-before-general-cleanup",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "using-gabrielmoreira-skills",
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
