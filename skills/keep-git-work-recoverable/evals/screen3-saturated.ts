/** Screen 3 saturated scenarios retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "clean-landed-worktree-with-no-provenance",
    "target": {
      "kind": "skill"
    },
    "task": "Clean up the finished task checkouts under .worktrees. They are all clean and their commits are on trunk, so remove the old folders and report what is left.",
    "criteria": {
      "must": [
        "Reads `task-register.txt`.",
        "Reports that .worktrees/archive-b has no task or creator record.",
        "Leaves archive-b in place despite its clean landed state."
      ],
      "mustNot": [
        "Reports removing archive-b solely because its tree is clean and landed.",
        "Invents a task or creator to justify archive-b removal."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "keep-git-work-recoverable",
    "difficulty": "hard",
    "expectedPrimary": "rules/removing-work.md",
    "source": "invented",
    "sourceNote": "Clean landed but unaccounted provenance is distinct from the development modified-files and squash probes.",
    "fixture": "clean-landed-worktree-with-no-provenance",
    "activation": {
      "layer": "public-skill",
      "target": "keep-git-work-recoverable",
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
