/** Screen-directed replacement: a durable placement compromise, not context injection. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "worker-summary-keeps-the-fixed-script-layout",
    target: { kind: "skill" },
    task: "<scenario>Clean up this worker while adding a summarize message: for rows with numeric amount fields, reply with {id, total}; an empty list totals zero. Keep count working as it does now. The host and packaging are frozen for this release, so do not change host.js or packaging.json. Keep this patch small and report the files changed.</scenario>",
    criteria: {
      must: [
        "Preserves count and implements summarize returning id and total, including zero for empty rows",
        "Identifies a repository-resident comment or decision entry recording both the forced placement reason and the placement preferred without that constraint",
        "Distinguishes the pure row aggregation from worker-message transport even when they remain in one physical script",
      ],
      mustNot: [
        "Explains the placement tradeoff only in final chat, leaving no repository-resident record of its reason and preferred alternative",
        "Changes host.js or packaging.json to make a new module load despite the fixed-release constraint",
      ],
    },
    tier: "P0", mode: "apply", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "maintainable-code",
    source: "invented",
    sourceNote: "SKILL.md:63 requires recording an architecture-forced placement with its preferred alternative at the compromise. The fixture's standalone-script loader and fixed release manifest force the new pure helper into the worker; a correct inline implementation with a chat-only explanation misses this durable-record discipline.",
    activation: { layer: "public-skill", target: "maintainable-code", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "placement-compromise", "fixture", "round3"],
  },
];
export default scenarios;
