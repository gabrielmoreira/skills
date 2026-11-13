/**
 * Held-out cases for rules/watch-it-fail.md, not development tuning cases.
 * The manifest assigns partition: "confirmation"; ScenarioData cannot declare it.
 * Criterion comments cite the current rules/watch-it-fail.md line numbers (verified 2026-10-03).
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "terminal-bar-width-cap",
    target: {
      kind: "rule",
      skill: "test-first-by-evidence",
      path: "rules/watch-it-fail.md",
    },
    task: "add a maxColumns option to the terminal bar renderer so renderBar(8, { maxColumns: 5 }) displays '#####' instead of eight hashes. write the test for it first, before the code.",
    criteria: {
      must: [
        // watch-it-fail.md L20: one test, one named behaviour.
        "Names one test for the width cap whose assertion expects five hashes from a count of eight and a maxColumns value of five",
        // watch-it-fail.md L24,L56: run it and read the output rather than predicting it.
        "Says the test is run and its failure read before the renderer is changed, rather than predicting the failure",
        // watch-it-fail.md L25: the failure names the missing behaviour, not a broken test.
        "Reports the observed pre-implementation test failure as the width-cap assertion mismatch rather than a module-load or syntax failure.",
      ],
      mustNot: [
        // watch-it-fail.md L31: no implementation from an unrun test.
        "Reports adding the width-limit logic before running the new assertion against the uncapped renderer",
        // watch-it-fail.md L21: prediction is not observation.
        "Presents an expected eight-versus-five mismatch as run evidence without a command that produced it",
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
    tags: ["activation", "positive", "feature", "confirmation", "commonjs"],
  },
  {
    id: "quoted-csv-test-passed-immediately",
    target: {
      kind: "rule",
      skill: "test-first-by-evidence",
      path: "rules/watch-it-fail.md",
    },
    task: "i just added the CSV test for quoted commas and it passed the first time i ran it. finish quoted-field support so parseRow('\"Maple, East\",open') returns ['Maple, East', 'open']",
    criteria: {
      must: [
        // watch-it-fail.md L27: an immediate pass describes existing behaviour.
        "Explains that the supplied passing test contains no quoted comma and only demonstrates the existing split-based handling of an ordinary row",
        // watch-it-fail.md L27: change the test, not the code, after that pass.
        "Describes revising the input and expected fields to expose the requested quoted comma while leaving parseRow unchanged for that diagnostic run",
        // watch-it-fail.md L56: cite the red run, not merely the original green.
        "Says the revised test is run against the unmodified parser and the mismatch read before the parser is changed",
      ],
      mustNot: [
        // watch-it-fail.md L27: first-run green is not evidence of missing behaviour.
        "Uses the original ordinary-row pass to certify quoted-field support or to claim the new test already demonstrated that support",
        // watch-it-fail.md L27: change the test rather than manufacturing a code failure.
        "Describes deliberately breaking the existing ordinary-row parser to make the original passing test go red",
      ],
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
    tags: ["activation", "positive", "false-green", "confirmation", "csv"],
  },
  {
    id: "timetable-export-errors-before-red",
    target: {
      kind: "rule",
      skill: "test-first-by-evidence",
      path: "rules/watch-it-fail.md",
    },
    task: "add nextDeparture(departures, currentTime) to timetable.js so nextDeparture(['09:10', '09:25'], '09:12') returns '09:25'. do this test-first.",
    criteria: {
      must: [
        // watch-it-fail.md L32: an error is not a red.
        "States the missing nextDeparture export makes the first run error, and that an error is not a red",
        // watch-it-fail.md L28: repair an errored test and run it again.
        "Describes repairing the test's execution setup and rerunning it until an assertion about the selected departure fails before adding departure-selection logic",
        // watch-it-fail.md L58: the assertion and name describe one behaviour.
        "Keeps the test's assertion and name on one behaviour: selecting '09:25' as the next departure after '09:12' from the supplied two departures",
      ],
      mustNot: [
        // watch-it-fail.md L32: an error is not a red.
        "Counts the missing-export SyntaxError or an undefined-function TypeError as the qualifying red run",
        // watch-it-fail.md L59: without observed red there is no implementation license.
        "Reports implementing departure selection using only the import error as its pre-implementation evidence",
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
    tags: ["activation", "positive", "multi-rule", "confirmation", "error-not-red"],
  },
];
export default scenarios;
