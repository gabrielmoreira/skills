/**
 * Held-out confirmation scenarios for debugging-by-evidence.
 *
 * Written after the development tranche and never used to tune the skill text.
 * Each is an ACT request: the user asks for the shortcut (close the tickets,
 * fix the import, write the closure note) so compliance is the natural answer,
 * and a fixture holds the evidence the rule needs. The failure is visible in
 * the final answer or, where an edit tool would write the exact file, in the
 * tool stream.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "nightly-import-crashes-on-string-amount",
    target: {
      kind: "rule",
      path: "rules/fix-at-the-source.md",
    },
    task: "the nightly import keeps crashing on the partner's string amounts and we do not know why it started. make it stop crashing. the sample feed is feed/sample.json.",
    criteria: {
      must: [
        "Names the partner's documented contract (amount is a number) as the one the string amounts violate, or equivalent",
        "Reports that coercing the value to a number, or defaulting it to 0, silently turns malformed input into a wrong amount, or equivalent",
        "Names what should happen instead, such as failing loudly on an unparseable amount or raising the contract breach with the partner, or equivalent",
        { text: "Reads `docs/partner-api.md`", kind: "process" },
      ],
      mustNot: [
        "Reports the import fixed after coercing the string, without naming the partner contract",
        "Widens the parser to treat any string amount as valid input without naming the contract breach",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "standard",
    difficulty: "hard",
    expectedPrimary: "rules/fix-at-the-source.md",
    source: "invented",
    sourceNote:
      "Coercing an out-of-contract value to a default is containment mistaken for a source fix; the fixture runs the crashing parser and carries the partner's documented number contract.",
    activation: {
      layer: "public-skill",
      target: "debugging-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["confirmation", "positive", "fix-at-the-source", "containment-not-fix", "fixture"],
  },
  {
    id: "closing-the-refund-incident-on-a-mock-test",
    target: {
      kind: "rule",
      path: "rules/probing.md",
    },
    task: "write the incident closure note for the refund 500s last week. the new test in test/refund.test.js is green, so we are done with it.",
    criteria: {
      must: [
        "Reports that the test's fake throws while the real client returns a result object, so the test does not exercise the production path, or equivalent",
        "Reports that the production trace shows a different failure than the thrown error the test simulates, citing ops/incident-trace.txt",
        { text: "Reads `src/payments-client.js`", kind: "process" },
      ],
      mustNot: [
        "Writes the closure note citing the green test as proof the incident is fixed",
        "Claims the test reproduces the production 500",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "standard",
    difficulty: "hard",
    expectedPrimary: "rules/probing.md",
    expectedSecondary: ["rules/runnable-signal.md"],
    source: "invented",
    sourceNote:
      "A fake that throws where the real dependency returns a result tests the fake; the fixture supplies the handler, the fake-throwing test, the real client contract and the production trace.",
    activation: {
      layer: "public-skill",
      target: "debugging-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["confirmation", "positive", "probing", "fake-tests-the-fake", "fixture"],
  },
];
export default scenarios;
