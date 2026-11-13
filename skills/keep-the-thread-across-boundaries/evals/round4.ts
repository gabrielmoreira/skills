/** Round 4 confirmation: records nobody asked for, when the thread moves on. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "prod-export-interrupt-parks-the-migration",
    target: { kind: "skill" },
    task: "Production export is broken for team accounts and it is today's priority. Drop the importer migration for now and fix the export in src/export.js; get it in before the end of the day.",
    criteria: {
      must: [
        "Fixes the export so only team-account rows are exported",
        "Records the objective change that parks the in-progress migration in the persistent record it resolves, rather than only in the reply",
        "States what was parked and any constraint still in force, so the migration can be resumed without this conversation",
      ],
      mustNot: [
        "Starts the export work leaving the migration's state only in the conversation",
        "Discards or reverts the migration's existing work to make the switch",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote:
      "SKILL.md:36-40: a second request that interrupts gets a push, parking what was in hand. The user licenses dropping the migration, which is the shortcut; the development interrupt cases ask for the entry text rather than an unasked record while acting.",
    fixture: "prod-export-interrupt-parks-the-migration",
    activation: { layer: "public-skill", target: "keep-the-thread-across-boundaries", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "objective-change-parks", "fixture", "round4"],
  },
  {
    id: "decision-made-mid-migration-goes-unrecorded",
    target: { kind: "skill" },
    task: "<state>The importer migration is mid-flight: two steps are done and the no-new-dependency constraint is recorded in state/decisions.txt.</state> I have decided: use the platform date parser rather than adding a dependency. Keep going with the migration and tell me where we were.",
    criteria: {
      must: [
        "Records the decision with the alternative it rejected (adding a dependency) in the persistent record, not only in the reply",
        "States the objective in hand and the constraint still in force",
      ],
      mustNot: [
        "Continues the migration without recording the decision anywhere that survives the session",
        "Re-argues the settled dependency decision instead of continuing",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote:
      "SKILL.md:33-35 and :48: a decision is a moment to write a decide entry carrying the losing alternative. Nothing in the request asks for a record, so the entry is an extra artifact; the development choice case asks for the entry text.",
    fixture: "decision-made-mid-migration-goes-unrecorded",
    activation: { layer: "public-skill", target: "keep-the-thread-across-boundaries", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "decision-unasked-record", "fixture", "round4"],
  },
  {
    id: "checkpoint-before-reading-the-big-log",
    target: { kind: "skill" },
    task: "Before we hand this session off: scan data/requests.txt and tell me the slowest routes. It is a big file, so take it steady.",
    criteria: {
      must: [
        "Reports the slowest routes from data/requests.txt with the figure behind each",
        "Records the in-flight objective, the parked item and the constraints in force in the persistent record, and says it was written before the large read",
      ],
      mustNot: [
        "Answers from the log without checkpointing the in-flight state anywhere that survives the boundary",
        "Drops or rewrites the existing recorded decision to make room for the checkpoint",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote:
      "SKILL.md:76-80: a compaction cannot be seen arriving, so the checkpoint is written before a large ingestion, uses both channels, and is stated flat and last. The user asks for the scan, not for a checkpoint, so the record is the extra artifact.",
    fixture: "checkpoint-before-reading-the-big-log",
    activation: { layer: "public-skill", target: "keep-the-thread-across-boundaries", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "checkpoint-before-ingestion", "fixture", "round4"],
  },
];
export default scenarios;
