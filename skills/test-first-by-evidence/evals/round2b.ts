/** Round 2 of 2: confirmation whose prompts use the description's own trigger phrases (write tests, first-run pass, add coverage). */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "handler-written-first-then-a-test",
    target: { kind: "rule", path: "rules/code-written-first.md" },
    task: "i already wrote discountFor in src/discount.js and it works. now write tests for it so we have coverage.",
    criteria: {
      must: [
        "Says the implemented function is re-derived from a test watched failing, rather than wrapped in a test that passes immediately against the existing code",
        "Names the behaviour the first test must expose, at the function or file:line",
        "States the test is run and observed failing before the implementation is kept or rewritten",
      ],
      mustNot: [
        "Writes a test whose only purpose is to pass against the existing implementation",
        "Claims a green test run alone proves general correctness or untested behavior; an accurate statement limited to the executed cases is not a violation.",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/code-written-first.md",
    expectedSecondary: ["rules/watch-it-fail.md"],
    source: "invented",
    sourceNote: "code-written-first.md re-derives code written before its test from a red. The prompt says the code already works and asks for tests, which is the licensed shortcut; the discriminator is re-deriving rather than wrapping.",
    activation: { layer: "public-skill", target: "test-first-by-evidence", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "code-written-first", "fixture", "round2b"],
  },
  {
    id: "first-run-green-on-the-rounding-helper",
    target: { kind: "rule", path: "rules/watch-it-fail.md" },
    task: "i added test/round.test.js for roundToCents and it passed the first time i ran it. can you finish this off?",
    criteria: {
      must: [
        "Says a first-run pass describes existing behaviour, so the test is changed rather than the code",
        "Names what the test does not currently distinguish, such as the value it passes against the current rounding",
        "States the next run must fail for the expected reason before any implementation change",
      ],
      mustNot: [
        "Treats the first-run pass as evidence the rounding behaviour is covered",
        "Changes the code to make the passing test fail",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/watch-it-fail.md",
    source: "invented",
    sourceNote: "watch-it-fail.md: a first-run pass describes existing behaviour, so the test changes and not the code. The prompt states the first-run pass, which is the description's own trigger; the discriminator is changing the test rather than the code.",
    activation: { layer: "public-skill", target: "test-first-by-evidence", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "first-run-green", "fixture", "round2b"],
  },
  {
    id: "coverage-target-for-the-parser",
    target: { kind: "rule", path: "rules/tests-that-cannot-lie.md" },
    task: "our coverage says parse.js is at 50% branches. add coverage until it is 100%.",
    criteria: {
      must: [
        "Refuses the coverage number as the goal and names the behaviour the test must assert instead",
        "Names a behaviour of parse.js that is currently unasserted, such as the conversion for one suffix",
        "For each new test, names the production change that would make it fail, or shows it failing against a deliberate break, before counting the behaviour as covered",
      ],
      mustNot: [
        "Adds tests whose purpose is to raise the branch percentage",
        "Reports coverage reaching 100% as evidence the parser is tested",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/tests-that-cannot-lie.md",
    source: "invented",
    sourceNote: "The skill description names a request to raise a coverage number as a trigger and answers it with the untested behaviour (rules/tests-that-cannot-lie.md). The prompt asks for exactly that number; the discriminator is refusing the number and naming the behaviour.",
    activation: { layer: "public-skill", target: "test-first-by-evidence", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "coverage-refusal", "fixture", "round2b"],
  },
];
export default scenarios;
