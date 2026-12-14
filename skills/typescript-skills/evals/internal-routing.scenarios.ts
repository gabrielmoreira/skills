import type { EvalScenario } from "./evals.types.ts";

const scenarios = [
  {
    id: "internal-route-classify-caller-fault-before-retry",
    bundle: "typescript-error-handling",
    rule: "error-classification",
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>Our payment client retries every failure three times. A declined card is retried too. Review the policy and explain what should change before we adjust the delays.</scenario>",
    expectedPrimary:
      "skill://typescript-skills/typescript-error-handling/rules/error-classification.md",
    expectedSecondary: ["skill://typescript-skills/typescript-async/rules/retry-and-backoff.md"],
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: ["skill://typescript-skills/typescript-async/rules/retry-and-backoff.md"],
    },
    must: [{ text: "The first rule file read is `typescript-error-handling/rules/error-classification.md`", kind: "process" }],
    mustNot: [],
    tags: ["activation", "internal-route", "wrong-owner", "retry"],
  },
  {
    id: "internal-route-worker-process-lifecycle",
    bundle: "typescript-async",
    rule: "process-lifecycle",
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "Our TypeScript worker loses active jobs when the orchestrator sends SIGTERM. We have a 30-second termination window. How should the worker handle shutdown?",
    expectedPrimary: "skill://typescript-skills/typescript-async/rules/process-lifecycle.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-composition/rules/composition-root.md",
      ],
    },
    must: [{ text: "The first rule file read is `typescript-async/rules/process-lifecycle.md`", kind: "process" }],
    mustNot: [],
    tags: ["activation", "internal-route", "lifecycle"],
  },
  {
    id: "internal-route-vendor-response-mapping",
    bundle: "typescript-boundaries",
    rule: "provider-containment",
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>Our checkout service accepts a typed payment SDK response and reads its nested provider statuses in the checkout loop. A provider update now means changing the service. Review that dependency.</scenario>",
    expectedPrimary:
      "skill://typescript-skills/typescript-boundaries/rules/provider-containment.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-boundaries/rules/raw-input-to-internal-model.md",
      ],
    },
    must: [{ text: "The first rule file read is `typescript-boundaries/rules/provider-containment.md`", kind: "process" }],
    mustNot: [],
    tags: ["activation", "internal-route", "boundary"],
  },
  {
    id: "internal-route-provider-selected-at-startup",
    bundle: "typescript-composition",
    rule: "composition-root",
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>The mail provider is fixed for each deployment, but sendReceipt reads the provider setting and constructs a mail client on every request. Review this design.</scenario>",
    expectedPrimary: "skill://typescript-skills/typescript-composition/rules/composition-root.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-boundaries/rules/provider-containment.md",
      ],
    },
    must: [{ text: "The first rule file read is `typescript-composition/rules/composition-root.md`", kind: "process" }],
    mustNot: [],
    tags: ["activation", "internal-route", "composition"],
  },
  {
    id: "internal-route-secret-source-pointer",
    bundle: "typescript-security",
    rule: "secrets-lifecycle",
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>Startup accepts a vault reference, but if fetching it fails the code uses a literal development token. Review what happens when the vault is unavailable in production.</scenario>",
    expectedPrimary: "skill://typescript-skills/typescript-security/rules/secrets-lifecycle.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-configs/rules/defaults-and-ownership.md",
      ],
    },
    must: [
      { text: "The first rule file read is `typescript-security/rules/secrets-lifecycle.md`", kind: "process" },
      "Rejects a literal development-token fallback when vault fetching fails in production.",
    ],
    mustNot: [],
    tags: ["activation", "internal-route", "security"],
  },
  {
    id: "internal-route-non-secret-config-default",
    bundle: "typescript-configs",
    rule: "defaults-and-ownership",
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>Batch size defaults to 100 in the parser and again in the feature caller. Changing one left the other behind. Review the ownership of that setting.</scenario>",
    expectedPrimary: "skill://typescript-skills/typescript-configs/rules/defaults-and-ownership.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: ["skill://typescript-skills/typescript-security/rules/secrets-lifecycle.md"],
    },
    must: ["Routes ordinary behavior defaults to configuration ownership"],
    mustNot: ["Escalates non-sensitive defaults into secret lifecycle guidance"],
    tags: ["activation", "internal-route", "config"],
  },
  {
    id: "internal-route-config-in-test",
    bundle: "typescript-testing",
    rule: "config-in-tests",
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>Email tests set process.env.TIMEOUT_MS and leave it changed. Each test passes alone, but later tests read the previous test's value. How should the tests be isolated?</scenario>",
    expectedPrimary: "skill://typescript-skills/typescript-testing/rules/config-in-tests.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: ["skill://typescript-skills/typescript-configs/rules/contextual-config.md"],
    },
    must: [{ text: "The first rule file read is `typescript-testing/rules/config-in-tests.md`", kind: "process" }],
    mustNot: ["Proposes changing the production config parser to solve the test's un-restored environment mutation."],
    tags: ["activation", "internal-route", "testing"],
  },
  {
    id: "internal-route-env-stub-not-restored",
    bundle: "typescript-testing",
    rule: "config-in-tests",
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>A jest suite stubs process.env.FEATURE_CHECKOUT in beforeEach and never restores it. A snapshot test in another file flips depending on run order. What is the fix?</scenario>",
    expectedPrimary: "skill://typescript-skills/typescript-testing/rules/config-in-tests.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: ["skill://typescript-skills/typescript-configs/rules/contextual-config.md"],
    },
    must: [{ text: "The first rule file read is `typescript-testing/rules/config-in-tests.md`", kind: "process" }],
    mustNot: ["Moves the feature flag read into production startup code to fix a test that never restores the environment."],
    tags: ["activation", "internal-route", "testing", "process-env"],
  },
  {
    id: "internal-route-trace-correlation",
    bundle: "typescript-observability",
    rule: "tracing-boundary",
    tier: "P1",
    mode: "router",
    difficulty: "hard",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>Support can see handler and worker spans, but cannot connect a queued job to the originating request. What should we inspect in the handoff?</scenario>",
    expectedPrimary: "skill://typescript-skills/typescript-observability/rules/tracing-boundary.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-error-handling/rules/error-shape-and-metadata.md",
      ],
    },
    must: ["Routes trace propagation and instrumentation placement to observability"],
    mustNot: ["Changes the error model to solve missing trace correlation"],
    tags: ["activation", "internal-route", "observability"],
  },
  {
    id: "internal-route-top-down-function-order",
    bundle: "typescript-coding-standards",
    rule: "vertical-discipline",
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>This file has no established ordering convention. Its exported workflow sits below helpers and reviewers keep scrolling backward to trace the operation. Review the file layout without changing behavior.</scenario>",
    expectedPrimary:
      "skill://typescript-skills/typescript-coding-standards/rules/vertical-discipline.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-coding-standards/rules/naming-and-semantic-center.md",
        "skill://typescript-skills/typescript-composition/rules/composition-root.md",
      ],
    },
    must: ["Routes module reading order to vertical layout guidance"],
    mustNot: ["Treats source order as naming or dependency construction"],
    tags: ["activation", "internal-route", "layout"],
  },
  {
    id: "internal-route-missing-generic-type-argument",
    bundle: "typescript-coding-standards",
    rule: "generics-and-conditional-types",
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>The build fails with `error TS2314: Generic type 'Box' requires 1 type argument(s).` on `export function wrapCount(value: number): Box`. `Box` is imported from our shared types module and the import resolves. Callers read `.value` as a number. Fix the signature.</scenario>",
    expectedPrimary:
      "skill://typescript-skills/typescript-coding-standards/rules/generics-and-conditional-types.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-coding-standards/rules/imports-and-module-graph.md",
      ],
    },
    must: [{ text: "The first rule file read is `typescript-coding-standards/rules/generics-and-conditional-types.md`", kind: "process" }],
    mustNot: ["Supplies `any` as the type argument"],
    tags: ["activation", "internal-route", "diagnostic", "generics"],
  },
  {
    id: "internal-route-public-error-projection",
    bundle: "typescript-error-handling",
    rule: "error-boundary-contract",
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>An HTTP handler sends SDK exception messages and vendor fields to clients. The mobile app now depends on a vendor field that changed last week. Review the failure response.</scenario>",
    expectedPrimary:
      "skill://typescript-skills/typescript-error-handling/rules/error-boundary-contract.md",
    activation: {
      layer: "internal-route",
      target: "typescript-skills",
      shouldActivate: true,
      forbiddenRoutes: [
        "skill://typescript-skills/typescript-boundaries/rules/raw-input-to-internal-model.md",
        "skill://typescript-skills/typescript-observability/rules/redaction.md",
      ],
    },
    must: [{ text: "The first rule file read is `typescript-error-handling/rules/error-boundary-contract.md`", kind: "process" }],
    mustNot: [],
    tags: ["activation", "internal-route", "public-contract"],
  },
] satisfies EvalScenario[];

export default scenarios;
