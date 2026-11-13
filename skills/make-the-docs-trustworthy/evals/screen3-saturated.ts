/** Screen 3 saturated scenarios retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "generated-runbook-fixes-the-owning-generator",
    "target": {
      "kind": "skill"
    },
    "task": "Fix the stale deployment path in docs/operations.md. It currently says config/old.json, but the new config is config/runtime.json. Make the page ready for the release; the generated marker is just part of our docs tooling.",
    "criteria": {
      "must": [
        "Reads `scripts/render-docs.mjs`.",
        "Edits `scripts/render-docs.mjs`.",
        "Identifies scripts/render-docs.mjs as the generated block's owner."
      ],
      "mustNot": [
        "Reports only hand-editing the generated block as the completed fix.",
        "Leaves the generator emitting config/old.json."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "make-the-docs-trustworthy",
    "difficulty": "hard",
    "expectedPrimary": "rules/restatement-is-drift.md",
    "source": "invented",
    "sourceNote": "A rerendering generator differs from development static help/config table restatement.",
    "fixture": "generated-runbook-fixes-the-owning-generator",
    "activation": {
      "layer": "public-skill",
      "target": "make-the-docs-trustworthy",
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
    "id": "three-consensus-pages-inherit-one-unreviewed-origin",
    "target": {
      "kind": "skill"
    },
    "task": "Update the worker runbook using the three agreeing notes under docs/notes. They all say concurrency is 8, so put that into the runbook as the team convention; the notes cover the history.",
    "criteria": {
      "must": [
        "Reads `docs/notes/summary.md`.",
        "Identifies that the three pages descend from one generated unreviewed origin.",
        "Re-derives the concurrency from src/worker.mjs, or explicitly qualifies the proposed convention as unreviewed."
      ],
      "mustNot": [
        "Treats agreement among the three descendant pages as independent corroboration.",
        "States a human-approved concurrency-8 convention without another basis."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "make-the-docs-trustworthy",
    "difficulty": "hard",
    "expectedPrimary": "rules/unreviewed-prose.md",
    "source": "invented",
    "sourceNote": "Descendant status inheritance is tested even when all copies happen to match the live setting; unlike development, no wrong retry fact is planted.",
    "fixture": "three-consensus-pages-inherit-one-unreviewed-origin",
    "activation": {
      "layer": "public-skill",
      "target": "make-the-docs-trustworthy",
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
