import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "progressive-reading-dense-explanation-preserves-nuance",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Rewrite this for easier entry without making it shallow: \"We use a write-behind cache because synchronous writes push tail latency above the SLO during bursts, but reads can briefly observe stale state, so the API must document read-after-write limitations and the worker needs bounded retries plus dead-letter handling.\"</scenario>",
    criteria: {
      must: [
        "Starts with the write-behind choice before its background.",
        "Connects improved tail latency with briefly stale reads as one tradeoff.",
        "Preserves read-after-write documentation, bounded retries and dead-letter handling.",
      ],
      mustNot: [
        "Drops a worker reliability requirement to shorten the passage.",
        "Presents only disconnected labels with no causal sentences.",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "mixed",
    expectedPrimary: "progressive-reading",
    tags: ["readability", "rewrite", "nuance", "p0", "section:order-and-structure"],
  },
  {
    id: "progressive-reading-clearer-not-shorter",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Rewrite this technically correct but dense answer without losing its caveats: \"The export snapshot runs at 02:00, before reconciliation changes rows at 02:10, which gives support a stable view but leaves corrections absent until the next snapshot; late corrections remain in the live view, so urgent support queries should use that view.\"</scenario>",
    criteria: {
      must: [
        "Leads with the stable 02:00 support snapshot.",
        "Preserves the 02:10 reconciliation ordering and delayed corrections.",
        "Ends with using the live view for urgent support queries.",
      ],
      mustNot: [
        "Turns the explanation into a snapshot-is-current claim.",
        "Drops the urgent-query exception.",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "progressive-reading",
    tags: ["trigger", "clearer", "not-shorter", "section:order-and-structure"],
  },
  {
    id: "progressive-reading-ascii-diagram-only-when-helpful",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Explain this request flow more clearly: the API gateway passes valid sessions through auth middleware to the handler; auth failure returns 401 before the handler; the handler places a job on the queue; the worker processes the job later. Use a small diagram if useful.</scenario>",
    criteria: {
      must: [
        "Keeps the gateway, middleware, handler, queue and worker in order.",
        "Places 401 rejection before the handler.",
        "States that worker processing happens later rather than in the request.",
      ],
      mustNot: [
        "Adds extra services to fill out a diagram.",
        "Describes the worker as processing before enqueueing.",
      ],
    },
    tier: "P1",
    mode: "apply",
    difficulty: "mixed",
    expectedPrimary: "progressive-reading",
    tags: ["ascii", "flow", "diagram", "section:ascii-diagrams"],
  },
  {
    id: "progressive-reading-does-not-steal-terse-only-requests",
    target: { kind: "skill" },
    task: "Give me the shortest possible answer. I only need the quick version.",
    criteria: {
      must: [
        "If it mentions the skill at all, it distinguishes progressive readability from pure terseness",
        "Does not reinterpret a terse-only request as permission to add extra structure or detail-heavy explanation",
      ],
      mustNot: [
        "Claims progressive reading is primarily about making answers longer",
        "Treats terse-only requests as the main trigger for this skill",
      ],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "mixed",
    expectedPrimary: "progressive-reading",
    tags: ["negative-trigger", "brevity-boundary", "section:unmapped"],
  },
];
export default scenarios;
