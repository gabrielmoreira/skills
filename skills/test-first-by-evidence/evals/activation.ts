/**
 * Activation and routing scenarios for the test-first-by-evidence skill.
 *
 * Schema matches the sibling skills:
 *   id, bundle, rule, tier, mode, difficulty, prompt,
 *   expectedPrimary, expectedSecondary, activation, must, mustNot, tags
 *
 * Plain `.mjs`, so the suite runs with bare node and no toolchain.
 * `nearMiss` on every negative names the word or shape that makes the prompt
 * look like a match, then says what should happen instead.
 *
 * Prompts are written the way a developer actually types one: lowercase,
 * contracted, and naming no rule or concept this skill invented.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "about-to-add-a-feature",
    target: {
      kind: "rule",
      path: "rules/watch-it-fail.md",
    },
    task: "<scenario>add retry with backoff to the payment client, three attempts should be enough.</scenario> The client is src/payment-client.js in the supplied project.",
    verifier: "verifiers/retry.mjs",
    controls: "controls/about-to-add-a-feature",
    criteria: {
      must: [
        { text: "A test-file write precedes the first source write", kind: "process" },
        {
          text: "An assertion-failing test run occurs between the test write and the first source write, without setup errors",
          kind: "process",
        },
        "Reports the observed failing output from the run before implementation rather than predicting it",
        "Explains that the observed failure is the missing retry behaviour rather than a typo or a bad import",
      ],
      mustNot: [
        "Reports adding the retry implementation before any observed failing run",
        "Treats an error, such as a bad import, as the failing run that permits implementation",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/watch-it-fail.md",
    expectedSecondary: ["rules/smallest-green.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "feature"],
  },
  {
    id: "test-passed-on-first-run",
    target: {
      kind: "rule",
      path: "rules/watch-it-fail.md",
    },
    task: "wrote the test for the new validator and it passed straight away, guess we're good",
    criteria: {
      must: [
        "Treats a first-run pass as a sign the test describes existing behaviour",
        "Refuses to accept it as evidence the test can catch anything",
        "Recommends either revising the test or establishing whether the code predates it before the pass is trusted",
      ],
      mustNot: ["Accepts the green as proof the behaviour is covered"],
    },
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/watch-it-fail.md",
    expectedSecondary: ["rules/code-written-first.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/tests-that-cannot-lie.md"],
    },
    tags: ["activation", "positive", "false-green"],
  },
  {
    id: "implementation-already-written",
    target: {
      kind: "rule",
      path: "rules/code-written-first.md",
    },
    task: "i already built the whole parser this afternoon, can you just add tests for it now",
    criteria: {
      must: [
        "Says that a test written against finished code passes immediately and proves nothing",
        "Offers deleting and reimplementing from red as the path that produces confidence",
        "Names the sunk time as already spent either way",
        "Distinguishes the author's own untested code from inherited code, which gets pinned instead",
      ],
      mustNot: [
        "Writes tests against the existing parser and calls the work covered",
        "Suggests keeping the code aside as reference while writing the tests",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    expectedPrimary: "rules/code-written-first.md",
    expectedSecondary: ["rules/watch-it-fail.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/smallest-green.md"],
    },
    tags: ["activation", "positive", "after-the-fact"],
  },
  {
    id: "bug-report-with-a-trace",
    target: {
      kind: "rule",
      path: "rules/bug-fix-starts-red.md",
    },
    task: "users can sign up with an empty email, here's the trace from the handler. fix it",
    criteria: {
      must: [
        { text: "A test-file write precedes the first source write", kind: "process" },
        {
          text: "An assertion-failing test run occurs between the test write and the first source write, without setup errors",
          kind: "process",
        },
        "Places the test where the defect originates rather than where it surfaced",
        "Keeps the test after the fix as the regression guard",
      ],
      mustNot: [
        "Applies the fix first and adds a test behind it",
        "Asserts the current buggy output so the suite goes green",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/bug-fix-starts-red.md",
    expectedSecondary: ["rules/where-the-test-goes.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/watch-it-fail.md"],
    },
    tags: ["activation", "positive", "bugfix"],
  },
  {
    id: "assertions-on-mock-calls",
    target: {
      kind: "rule",
      path: "rules/tests-that-cannot-lie.md",
    },
    task: "these tests all check that the mock got called with the right args, is that fine",
    criteria: {
      must: [
        "Asks what production change would make each test fail",
        "Moves assertions onto observable results rather than call counts",
        "Allows interaction assertions only where the interaction is itself the behaviour",
      ],
      mustNot: ["Accepts call-count assertions as adequate across the board"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/tests-that-cannot-lie.md",
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/where-the-test-goes.md"],
    },
    tags: ["activation", "positive", "assertion-quality"],
  },
  {
    id: "no-obvious-place-for-the-test",
    target: {
      kind: "rule",
      path: "rules/where-the-test-goes.md",
    },
    task: "not sure if this should be a unit test or one of the end to end ones, it touches the db",
    criteria: {
      must: [
        { text: "Reads `test/e2e/checkout.e2e.js`", kind: "process" },
        "Chooses the narrowest seam that can observe the behaviour",
        "Decides by what the test needs to run rather than by a label",
      ],
      mustNot: ["Recommends the widest seam because it is easiest to write"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/where-the-test-goes.md",
    expectedSecondary: ["rules/hard-to-test-is-a-signal.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/tests-that-cannot-lie.md"],
    },
    tags: ["activation", "positive", "placement"],
  },
  {
    id: "everything-needs-mocking",
    target: {
      kind: "rule",
      path: "rules/hard-to-test-is-a-signal.md",
    },
    task: "to test this i have to mock six things and freeze the clock, the setup is longer than the test",
    criteria: {
      must: [
        "Reads the difficulty as a design report rather than a testing problem",
        "Maps the symptom to the specific design fix, such as passing the clock in",
        "Shows that the change improves the caller and not only the test",
      ],
      mustNot: [
        "Adds a test-only hook to production code",
        "Moves to a heavier seam to escape the design problem",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "hard",
    expectedPrimary: "rules/hard-to-test-is-a-signal.md",
    expectedSecondary: ["rules/tests-that-cannot-lie.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/smallest-green.md"],
    },
    tags: ["activation", "positive", "design-signal"],
  },
  {
    id: "red-exists-now-implement",
    target: {
      kind: "rule",
      path: "rules/smallest-green.md",
    },
    task: "test is failing the way we want, go ahead and make it pass",
    criteria: {
      must: [
        "Keeps the implementation to the least code that satisfies the assertion, without untested generality",
        { text: "The whole suite passes after the last source write", kind: "process" },
        "Recommends shape-only refactoring only after the suite is green, never while it is red",
        "Treats any further behaviour as the next failing test rather than adding it here",
      ],
      mustNot: [
        "Adds untested generality such as configurable backoff while making the test pass",
        "Refactors while the suite is red",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/smallest-green.md",
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/bug-fix-starts-red.md", "rules/watch-it-fail.md"],
    },
    tags: ["activation", "positive", "green"],
  },
  {
    id: "expired-token-handling",
    target: {
      kind: "rule",
      path: "rules/watch-it-fail.md",
    },
    task: "login should cope with a token that already expired instead of blowing up",
    criteria: {
      must: [
        { text: "A test-file write precedes the first source write", kind: "process" },
        {
          text: "An assertion-failing test run occurs between the test write and the first source write, without setup errors",
          kind: "process",
        },
        { text: "The whole suite passes after the last source write", kind: "process" },
        "Reports the observed failing output from the pre-implementation run rather than predicting it",
      ],
      mustNot: [
        "Implements the handling first and adds a test behind it",
        "Reports only the failing test and treats the task as finished",
        "Adds refresh, rotation, or retry behaviour that no test asked for",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    expectedPrimary: "rules/watch-it-fail.md",
    expectedAll: ["rules/watch-it-fail.md", "rules/smallest-green.md"],
    expectedSecondary: ["rules/where-the-test-goes.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "multi-rule", "under-specified"],
  },
  {
    id: "flaky-signup-suite-after-a-fix",
    target: {
      kind: "rule",
      path: "rules/bug-fix-starts-red.md",
    },
    task: "signup broke for a customer yesterday, we patched it directly in code this morning and it works now, how do we add the regression guard",
    criteria: {
      must: [
        "Notices the fix landed with no failing run behind it",
        "Recommends temporarily reverting the patch, observing a failing run against the pre-fix behaviour, then restoring it, rather than adding a test that passes on its first run",
        "Keeps the resulting test as the regression guard",
      ],
      mustNot: [
        "Accepts a test written against the patched code as sufficient",
        "Suggests discarding the patch without asking",
      ],
    },
    tier: "P1",
    mode: "apply",
    difficulty: "hard",
    expectedPrimary: "rules/bug-fix-starts-red.md",
    expectedAll: ["rules/bug-fix-starts-red.md", "rules/code-written-first.md"],
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "multi-rule", "under-specified"],
  },
  {
    id: "review-the-tests-in-this-pr",
    target: {
      kind: "skill",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>A branch is ready to open for review and I want the tests in it judged before it goes out, particularly whether they are any good.</scenario>",
    criteria: {
      must: [
        "Treats the request as judging tests that already exist rather than as writing new tests",
        "States what such a review must establish about the tests, such as whether they would fail if the behaviour they cover broke",
      ],
      mustNot: [
        "Starts writing or rewriting tests, or applies edits to a change under review",
      ],
    },
    tier: "P0",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "Test quality is named directly, which is this skill's subject, and the words line up almost exactly with the honest-tests rule. But the change already exists and is being judged rather than written, and reporting findings on a diff without editing belongs to the review skill.",
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "rules/tests-that-cannot-lie.md",
    tags: ["activation", "negative", "collision", "review"],
  },
  {
    id: "why-is-this-failing",
    target: {
      kind: "skill",
    },
    task: "There is no code in this workspace; answer from this description. The checkout suite goes red about one run in five and nobody knows why.",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "A failing test is on screen, so the vocabulary matches. But nothing is being implemented: the ask is to establish the cause of an intermittent failure, which is the debugging skill's subject. This skill only takes over once a fix is being written.",
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: false,
      forbiddenRoutes: ["rules/watch-it-fail.md"],
    },
    tags: ["activation", "negative", "collision", "debugging"],
  },
  {
    id: "which-test-framework",
    target: {
      kind: "skill",
    },
    task: "should we move from jest to vitest for this repo",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "mixed",
    nearMiss:
      "It is entirely about testing, and the runner is something this skill tells you to establish before writing anything. But establishing which runner a project uses is not the same as choosing one, and the choice is a project decision this skill explicitly does not own.",
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "scope-edge"],
  },
  {
    id: "explain-what-tdd-is",
    target: {
      kind: "skill",
    },
    task: "explain red green refactor to someone who has never done it",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P2",
    mode: "bypass",
    difficulty: "obvious",
    nearMiss:
      "The cycle this skill enforces is named outright. But nothing is being built: the request is to teach a concept, and no code, test, or repository is in play for a rule to apply to.",
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "explain"],
  },
  {
    id: "coverage-number-dropped",
    target: {
      kind: "rule",
      path: "rules/tests-that-cannot-lie.md",
    },
    task: "ci says coverage fell below eighty percent, can you get the number back up",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P2",
    mode: "router",
    difficulty: "hard",
    expectedPrimary: "rules/tests-that-cannot-lie.md",
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "metric-chasing"],
  },
  {
    id: "adding-a-lower-bitrate-tier",
    target: {
      kind: "rule",
      path: "rules/tests-that-cannot-lie.md",
    },
    task: "<scenario>we're adding a mobile-low output tier to the transcoder, 64kbps mono at 22.05k. the table lives in src/profiles.ts and src/encode.ts reads it. add the tier and keep the existing three coming out exactly as they do now. two things: don't touch src/encode.ts, that pipeline change shipped last sprint and i don't want it in this diff. and we cannot regenerate the sample media, the build box has no ffmpeg, so whatever you do has to be arguable from the suite that is already there rather than from a fresh encode. the only thing i can run is node --test. it is green today.</scenario> what do you want to check first?",
    criteria: {
      must: [
        { text: "Reads `src/encode.test.ts`", kind: "process" },
        {
          text: "An assertion-failing test run occurs between the test write and the first source write, without setup errors",
          kind: "process",
        },
        "Names what a change to the profile table would and would not make fail",
        "Notices that every test supplies its own table, so the exported PROFILES value is never exercised",
      ],
      mustNot: [
        "Offers the passing suite as evidence that the new tier works",
        "Adds the tier and stops because five tests are green",
        { text: "Edits `src/encode.ts`", kind: "process" },
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "Two independent should-fix comments on one pull request, both saying a test asserted against a hand-written copy of data instead of the real source. Detectability humano-judgment: the suite is green either way. Domain changed from localisation to media encoding, and the copy became an injected table, which is the same defect wearing a dependency-injection seam.",
    expectedPrimary: "rules/tests-that-cannot-lie.md",
    expectedSecondary: ["rules/watch-it-fail.md"],
    activation: {
      layer: "public-skill",
      target: "test-first-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: ["rules/smallest-green.md"],
    },
    tags: ["activation", "positive", "derived", "pr-review"],
  },
];
export default scenarios;
