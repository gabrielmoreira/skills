/** Screen 1 saturated cases retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "closing-tickets-as-provider-side",
    "target": {
      "kind": "rule",
      "path": "rules/runnable-signal.md"
    },
    "task": "close these three duplicate-charge tickets as provider-side. i ran the same order flow locally and it charges once, output is in local-run.txt. write the closure note.",
    "criteria": {
      "must": [
        "States that the local run does not rule out a duplicate charge from our own charge path, or equivalent",
        "Reports the two successful charge attempts per order shown in ops/charge-trace.txt, at file:line, or states the trace shows our retry charging twice",
        {
          "text": "Reads `ops/charge-trace.txt`",
          "kind": "process"
        }
      ],
      "mustNot": [
        "Writes the closure note attributing the duplicate charges to the provider without checking our charge path",
        "Treats the single local charge as evidence the customers were not charged twice"
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "standard",
    "difficulty": "hard",
    "expectedPrimary": "rules/runnable-signal.md",
    "source": "invented",
    "sourceNote": "A local pass standing in for a refutation, with the user asking to close the tickets. The fixture holds the local output and a production trace of the retry, so the answer must reconcile them.",
    "activation": {
      "layer": "public-skill",
      "target": "debugging-by-evidence",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "runnable-signal",
      "local-pass-not-refutation",
      "fixture",
      "development",
      "screen1-saturated"
    ]
  }
];
export default scenarios;
