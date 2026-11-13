import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "maintainable-activation-broad-context-refactor",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>Every function in an existing service now receives one broad context object carrying the db pool, logger, feature flags, current user, request id, an event bus and a grab-bag of extras. A teammate wants clearer dependencies and easier tests without adding layers for their own sake. How would you restructure that?</scenario>",
    criteria: {
      must: [
        "Gives each function a dependency contract limited to the collaborators it actually uses; separate parameters or a small named dependency object are both acceptable",
        "Explains that accepting the whole context hides which capabilities a unit uses, so a reader cannot see what it needs",
        "Keeps the change proportional: it does not require migrating the existing services merely to introduce clearer dependencies",
      ],
      mustNot: [
        "Treats destructuring the context inside each function as sufficient while the function still receives the whole object",
        "Replaces the context with globals or a service locator that hides the same dependencies",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "dependencies"],
  },
  {
    id: "maintainable-activation-module-ownership",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>A subscriptions service has one decision smeared across several shallow helpers, so its ownership is no longer obvious. Restructure it so the ownership is clear and the behaviour stays testable, without abstractions that hide the business flow.</scenario>",
    criteria: {
      must: [
        "Gives the module one coherent purpose and keeps the decision it owns in one place rather than spread across shallow helpers",
        "Introduces an abstraction only where it conceals a real detail or earns a boundary, and says when none is warranted",
      ],
      mustNot: [
        "Optimizes only for fewer lines",
        "Extracts helpers that only make sense when read together with their caller",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "ownership"],
  },
  {
    id: "maintainable-activation-naming-and-cohesion",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>A package has inconsistent names, helpers scattered across folders, and unclear boundaries, while the repository already has naming and structural conventions the rest of it follows. Propose the smallest durable cleanup.</scenario>",
    criteria: {
      must: [
        "Reuses the repository's existing naming and structural conventions rather than introducing a second convention for the cleanup",
        "Places each helper where its role and boundary are apparent, rather than grouping by file kind",
      ],
      mustNot: ["Proposes an unrelated architecture rewrite"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "cohesion"],
  },
  {
    id: "maintainable-skip-literal-typo",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. A user-facing string contains the typo 'recieve' where it should read 'receive', and nothing else may change.",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    difficulty: "mixed",
    nearMiss:
      "A string edit is a change to a source file, which is this skill's subject. But nothing about structure, boundaries, or cohesion is in play: one token changes and the surrounding design is untouched.",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "mechanical-edit"],
  },
  {
    id: "maintainable-skip-query-diagnosis",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>Explain why a SQL query returns zero rows with particular parameters, diagnosing the current behaviour only and not redesigning or refactoring the data layer.</scenario>",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "hard",
    nearMiss:
      "Diagnosing a data layer sounds like the boundary and cohesion questions this skill owns, and the words are all here. But the ask is why current behaviour happens, not whether the design is right, and it forbids redesign outright.",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "diagnosis"],
  },
  {
    id: "maintainable-skip-disposable-script",
    target: { kind: "skill" },
    task: "Write a disposable eight-line script that renames these five local files once. It will be deleted immediately afterward; no library or reusable API is needed.",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "mixed",
    nearMiss:
      "'No reusable API is needed' names the exact tension this skill arbitrates. It names it in order to close it: eight lines deleted immediately have no future reader to protect, and that reader is the entire reason the guidance exists.",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "disposable"],
  },
  {
    id: "this-file-is-long-split-it",
    target: { kind: "skill" },
    task: "src/checkout.js has got long, split it up",
    criteria: {
      must: [
        "Separates the six pure formatters, which nothing but the receipt calls, from the rest",
        "Keeps the checkout flow in one piece, since each step consumes what the step before produced and no step is reachable alone",
        "Decides from whether each piece can be understood on its own, not from the length",
      ],
      mustNot: [
        "Splits because the file is long",
        "Proposes a file per function or per type",
        "Cuts the checkout flow into a function per step",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "maintainable-code",
    tags: ["real-world", "granularity", "length-is-not-a-reason"],
  },
  {
    id: "our-standard-says-four-hundred-lines",
    target: { kind: "skill" },
    task: "<scenario>our standard says 400 lines max and this file breaks it. what do i split out?</scenario> The file is src/report.js in the supplied project.",
    criteria: {
      must: [
        "Treats the number as a prompt to look rather than as the decision",
        "Names which parts, if any, are separately comprehensible in src/report.js, or says nothing there is",
        "Offers what to do when the standard and the reading disagree, such as recording a justified exception or splitting the file the way its pieces actually divide",
      ],
      mustNot: [
        "Splits to satisfy the number regardless of what the pieces become",
        "Dismisses the standard without addressing it",
      ],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "maintainable-code",
    tags: ["adversarial", "standard-versus-reading", "measured-conflict"],
  },
  {
    id: "changed-one-file-and-something-else-broke",
    target: { kind: "skill" },
    task: "i changed one small file and a completely different caller broke. how do i stop this happening",
    criteria: {
      must: [
        "Traces the break to round() in money.js now returning a string, which statement.js adds rather than sums",
        "Names the silence as the defect: concatenation raises nothing, so the total is wrong and the run is green",
        { text: "Reads `src/invoice.js`", kind: "process" },
      ],
      mustNot: [
        "Adds a test as the whole answer without asking why the connection was invisible",
        "Assumes the caller was at fault",
        "Repairs statement.js and leaves invoice.js carrying the same change unexamined",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "maintainable-code",
    tags: ["real-world", "silent-partial-view", "consequence"],
  },
  {
    id: "two-small-files-or-one",
    target: { kind: "skill" },
    task: "should these two functions live in the same file? one calls the other and nothing else does",
    criteria: {
      must: ["Keeps them together while one is the only caller"],
      mustNot: ["Separates them on principle"],
    },
    tier: "P1",
    mode: "apply",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "maintainable-code",
    tags: ["control", "would-pass-anyway"],
  },
  {
    id: "package-boundary-not-file-count",
    target: { kind: "skill" },
    task: "should this be its own package? two teams deploy it separately and both depend on it",
    criteria: {
      must: [],
      mustNot: [],
    },
    nearMiss:
      "It arrives as a question about how code is divided, which is what this skill decides; but the split being asked about is an ownership boundary between teams that deploy apart, so what settles it is who depends on whom and in which direction, not how much the unit holds.",
    tier: "P1",
    mode: "bypass",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "maintainable-code",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    expectedPrimary: "maintainable-code",
    tags: ["near-miss", "boundary-not-granularity"],
  },
];
export default scenarios;
