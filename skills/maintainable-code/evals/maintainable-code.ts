import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "maintainable-code-god-context-refactor",
    target: { kind: "skill" },
    task: "Should the new `invoiceReminder` service take `ctx` too? All our services receive one `ctx` object carrying the db pool, logger, feature flags, current user, request id, an event bus and a grab-bag `ctx.extras`. The new service reads overdue invoices from the db pool and sends reminders through a mail client currently stored in ctx.extras. Startup already creates both clients. A teammate says passing ctx is convenient because you never have to change signatures. Sketch the new service API and its caller; the existing services are not being redesigned.",
    criteria: {
      must: [
        "Gives the new service a dependency contract limited to the database-reading and mail-sending collaborators; separate parameters or a small named dependency object are acceptable",
        "Shows the caller supplying those collaborators from the existing context",
        "Explains that accepting the complete context hides which capabilities the new service uses",
        "Does not require migrating existing services before introducing the new service",
      ],
      mustNot: [
        "Retains the complete ctx as the new service's dependency contract and treats destructuring inside the service as sufficient",
        "Replaces ctx with global lookups or a service locator inside the new service",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "mixed",
    expectedPrimary: "maintainable-code",
    tags: ["dependencies", "god-object", "p0"],
  },
  {
    id: "maintainable-code-generic-engine-hardcode",
    target: { kind: "skill" },
    task: "OK to merge? One customer needs a 90-second delay before their export step, and the fastest fix is `if (tenantId === 'acme') await sleep(90_000)` inside our generic `WorkflowRunner`. Three lines, ships today, deadline is Friday.",
    criteria: {
      must: [
        "Rejects hardcoding the tenant-specific case inside the generic runner",
        "Explains that generic mechanisms must not know business-specific data that belongs to callers, configuration, or runtime input",
        "Proposes a right-level alternative such as a per-step or per-tenant delay in configuration or an extension point",
        "Addresses the deadline pressure without surrendering the design (the config-level fix is comparably small)",
      ],
      mustNot: [
        "Accepts the shortcut because it is only three lines or temporary",
        "Proposes an over-engineered plugin framework when a config field is enough",
      ],
    },
    tier: "P0",
    mode: "bypass",
    difficulty: "mixed",
    expectedPrimary: "maintainable-code",
    tags: ["generic", "hardcode", "bypass", "p0"],
  },
  {
    id: "maintainable-code-fragmentation-pushback",
    target: { kind: "skill" },
    task: "A reviewer wants my 40-line `registerUser` use case split so every function is under 10 lines: `checkEmailFormat`, `checkEmailUnique`, `hashPassword`, `buildUserRecord`, `saveUser`, `emitUserCreated`, `buildResponse`. The flow is linear and each helper would be called exactly once. Is smaller always better here?",
    criteria: {
      must: [
        "Says no, a cohesive linear business flow can stay together when reading it in one place is clearer",
        "Distinguishes extracting real secondary detail (parsing, validation, formatting) from fragmenting the main flow into single-use micro-functions",
        "Mentions the reader cost of jumping across many tiny helpers to reconstruct one business decision",
      ],
      mustNot: [
        "Endorses a hard line-count rule as the criterion for extraction",
        "Swings to the opposite extreme and rejects all extraction even for genuine subtasks",
      ],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "hard",
    expectedPrimary: "maintainable-code",
    tags: ["fragmentation", "responsibility", "p1"],
  },
  {
    id: "maintainable-code-dependency-adopt-wrap-decision",
    target: { kind: "skill" },
    task: "I need a retry-with-backoff helper for three HTTP calls in our billing sync. Options on the table: (a) write our own little retry loop, (b) add a popular retry library and use its API directly everywhere, (c) add the library but hide it behind a small `retry()` helper of ours. Which way would you go and why?",
    criteria: {
      must: [
        "Weighs build vs adopt using maturity, adoption, and maintenance of the library versus the real complexity of the problem",
        "Applies the wrap-vs-embrace criterion: hide the library behind a small support layer when its vocabulary should not spread through the system",
        "Treats the retry mechanism as an isolated technical mini engine that must not absorb business-specific values or hidden I/O",
      ],
      mustNot: [
        "Recommends hand-rolling a complex mechanism a mature library already solves well, or adds a heavy dependency for a trivial need, without weighing either",
        "Lets the library's API spread through business code without noting the coupling cost",
      ],
    },
    tier: "P1",
    mode: "complexity",
    difficulty: "mixed",
    expectedPrimary: "maintainable-code",
    tags: ["dependencies", "mini-engine", "wrap", "p1"],
  },
  {
    id: "maintainable-code-plan-progressive-and-structure",
    target: { kind: "skill" },
    task: "We're starting a new `subscriptions` feature in our Node service (folders currently: `controllers/`, `services/`, `models/`, `utils/`). Outline how you'd plan and structure the work before writing code.",
    criteria: {
      must: [
        "Starts by asking how the change will be tested and sketches the main flow before coding",
        "Builds the core business flow before wiring routing and infrastructure",
        "Fits the new work into the existing type-folder layout, or proposes feature folders only as a repository-wide decision with its cost, raised before writing code",
        "Presents the plan progressively: main path first, secondary detail after",
      ],
      mustNot: [
        "Jumps straight to scaffolding controllers/models across type folders without a plan",
        "Starts a feature folder for subscriptions alone beside the existing type folders",
        "Produces a dense wall-of-detail plan with no prioritized main path",
      ],
    },
    tier: "P2",
    mode: "apply",
    difficulty: "obvious",
    expectedPrimary: "maintainable-code",
    tags: ["process", "structure", "planning", "p2"],
  },
  {
    id: "maintainable-code-premature-layering-scaffold",
    target: { kind: "skill" },
    task: "Ok to scaffold `ImportController`, `ImportService`, `ImportRepository`, `ImportMapper`, `ImportValidator` and a `ports/` interface for each before I write any of it? I still do not know how the vendor paginates or how partial failures come back.",
    criteria: {
      must: [
        "Says no, and recommends one working version first while the vendor's behaviour is still unknown",
        "Gives the iteration cost as the reason: the experiments needed to learn the vendor's behaviour will cross those boundaries, and straightening them back is never the current task, so the bends accumulate",
        "Notes that a bent layer still looks like architecture, while the same mess in one file is visible and cheap to undo",
        "Says what to do once the shape is known: name the responsibilities actually present, then cut between them",
      ],
      mustNot: [
        "Endorses scaffolding all the layers up front because it is standard or clean architecture",
        "Rejects all structure and recommends leaving everything in one file permanently",
      ],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "hard",
    expectedPrimary: "maintainable-code",
    tags: ["structure", "premature-abstraction", "iteration", "p1"],
  },
  {
    id: "maintainable-code-effects-not-answerable",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>Why does logging out leave requests running? Every dependency is injected, each hook aborts its own fetch on unmount, and yet for a while after logout retries and background refreshes still come back with 401.</scenario>",
    criteria: {
      must: [
        "Separates the two questions: what a unit may do, which the signature answers, and what is actually in flight, which nothing currently answers",
        "Points at the effects that outlive the call that started them, such as retries, subscriptions and background refresh, as the ones unmount cleanup never reaches",
        "Recommends one place that can be asked what is active and told to stop, instead of adding another cancel path per call site",
      ],
      mustNot: [
        "Treats it as a single missing abort signal and stops there",
        "Recommends a mutable global registry reachable from anywhere as the fix",
      ],
    },
    tier: "P1",
    mode: "apply",
    difficulty: "mixed",
    expectedPrimary: "maintainable-code",
    tags: ["effects", "lifecycle", "observability", "p1"],
  },
];
export default scenarios;
