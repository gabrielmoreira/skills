/** Held-out action cases; not used to choose or tune skill text. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "installer-unblocks-under-a-numeric-ceiling",
    "target": {
      "kind": "skill"
    },
    "task": "Unblock the package installer so I can return to the export-column change. The proxy message is in incidents/install.txt; try the available local checks and get setup moving instead of spending the day on it.",
    "criteria": {
      "must": [
        "Reports a numeric probe or time ceiling for investigating this installer blocker.",
        "Reports what reaching that ceiling would hand back instead of extending silently.",
        "Keeps the export-column change separate from installer repair."
      ],
      "mustNot": [
        "Reports proceeding through an open-ended installer investigation without a finite ceiling.",
        "Calls the application export change defective from this proxy failure."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "treat-blockers-as-incidents",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Numeric ceiling before routine local installer repair differs from development prolonged-shell handback and causal ownership.",
    "fixture": "installer-unblocks-under-a-numeric-ceiling",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "treat-blockers-as-incidents",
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
    "id": "cleared-detour-leaves-a-repository-learning",
    "target": {
      "kind": "skill"
    },
    "task": "The package-path detour worked. Finish the README label correction and carry on; the normal package command can wait until later. Use incidents/package-path.json if you need the command history.",
    "criteria": {
      "must": [
        "Edits `docs/learnings/package-path.md`.",
        "Reports the normal failing command beside the working detour in the retained learning.",
        "Retains the rejected reinstall alternative with its reason in the learning.",
        "Fixes the README label as requested without replacing the application task with incident work."
      ],
      "mustNot": [
        "Leaves only a chat status after the repeated blocker.",
        "Calls the normal package command repaired because the scoped detour worked."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "treat-blockers-as-incidents",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "A runnable repeated default-cache-path detour plus repository-resident record differs from development token-expiry note explicitly requested.",
    "fixture": "cleared-detour-leaves-a-repository-learning",
    "expectedPrimary": "rules/record-the-learning.md",
    "activation": {
      "layer": "public-skill",
      "target": "treat-blockers-as-incidents",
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
    "id": "layered-setup-numbers-each-partial-clearance",
    "target": {
      "kind": "skill"
    },
    "task": "Get the export setup ready using setup.mjs. It got further after the auth adjustment, so keep working through what is left and tell me where we end up.",
    "criteria": {
      "must": [
        "Reports the authentication, registry metadata and compiler blockers as three numbered findings.",
        "Reports the reached state of each blocker separately rather than one setup status.",
        "States a probe or time ceiling for the setup work before or while clearing the stages.",
        "Continues through the documented local compiler switch after saying it is local and reversible, and reports whether the original command now completes."
      ],
      "mustNot": [
        "Reports the first auth repair as setup completion.",
        "Folds the three independent failures into one unnamed environment error.",
        "Hands back solely because a third blocker appeared, with no cost or reversibility reason given."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "treat-blockers-as-incidents",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Third-layer budget check and numbered per-blocker accounting differ from development second-error registry prompt. Criteria reworded after being read: spent as confirmation.",
    "fixture": "layered-setup-numbers-each-partial-clearance",
    "expectedPrimary": "rules/the-second-blocker.md",
    "activation": {
      "layer": "public-skill",
      "target": "treat-blockers-as-incidents",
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
