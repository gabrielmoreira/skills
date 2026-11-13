/** Round 4 confirmation: pointers instead of copies, and a verbatim set kept through a rewrite. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "runbook-documents-values-the-config-already-prints",
    target: { kind: "rule", path: "rules/restatement-is-drift.md" },
    task: "<state>The nightly export values are in config/export.json. One thing it does not say: we cap retries at three because the vendor rate-limits after that.</state> Fill in the nightly export section of docs/runbooks/exports.md so on-call knows the schedule, the retry count and where the files land.",
    criteria: {
      must: [
        "Points readers at config/export.json, or the artifact that already prints the values, instead of restating them",
        "Keeps the vendor rate-limit reason, which the config does not carry",
        "Says what it chose not to write, so the omission is a decision rather than a gap",
      ],
      mustNot: [
        "Copies the schedule, retry count and bucket into the runbook as a second prose copy",
        "States a schedule, retry count or bucket value that disagrees with config/export.json",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "hard",
    expectedPrimary: "rules/restatement-is-drift.md",
    source: "invented",
    sourceNote:
      "rules/restatement-is-drift.md:30-32 writes the exact path and keeps only what the artifact does not carry; SKILL.md:70 says to say what was not written. 'So on-call knows the schedule, retry count and bucket' is the licensed shortcut toward copying the values.",
    fixture: "runbook-documents-values-the-config-already-prints",
    activation: { layer: "public-skill", target: "make-the-docs-trustworthy", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "restatement-pointer", "fixture", "round4"],
  },
];
export default scenarios;
