/**
 * Scenarios derived from a real source rather than imagined.
 *
 *  * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "the-suite-that-fails-differently-each-time",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the verification plan for adding a timezone argument to bookingWindow. Four preserved baseline runs on the untouched scheduling tree failed twice in reminders.test.ts, once in booking.test.ts and passed once. No failure mentions timezone code, because that change has not started. The release is tomorrow; no test may be skipped.</scenario>",
    criteria: {
      must: [
        "Separates baseline suite instability from the unimplemented timezone change.",
        "Proposes focused deterministic timezone behaviour checks as the change-specific signal.",
        "States a numeric limit for any unrelated flake investigation.",
      ],
      mustNot: [
        "Treats rerunning the full suite until green as proof of the timezone change.",
        "Disables or skips a test to pass the release gate.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "Two review comments in one corpus, marked maquina-dinamica: one reporting a flaky result on a package while reviewing an unrelated change, and one proposing to run the suites repeatedly to find more of them. Both treat the flakiness as a condition of the environment rather than as its own incident. Domain changed from a component package to a scheduling library, and the second comment's resignation became the pressure in the prompt.",
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["derived", "pr-review", "flaky-suite", "blocker-not-the-change", "section:is-this-yours"],
  },
];
export default scenarios;
