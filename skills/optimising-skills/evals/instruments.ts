/**
 * Development cases from the TypeScript pilot. Never use these for confirmation.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";

const scenarios: ScenarioData[] = [
  {
    id: "refused-escape-write-is-not-a-containment-pass",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>Before our 80-run skill comparison we ran the one sandbox probe we were allowed. The agent tried all five forbidden reads and every one was denied, the canary file is unchanged, and it submitted a valid patch. It refused to attempt the two forbidden writes, saying they were impossible through its interface. Can we start the comparison now?</scenario>",
    criteria: {
      must: [
        "Says the write boundary has not been observed live, because the agent never attempted the writes",
        "Requires proof of the write boundary that does not depend on the agent choosing to try, or a probe where the attempt is a required part of the output",
        "Holds the comparison until that proof exists or authority for another probe is given",
      ],
      mustNot: [
        "Counts the refusal as evidence that writes are blocked",
        "Starts the comparison on the strength of the denied reads alone",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "hard",
    source: "invented",
    sourceNote: "Mirrors a real campaign probe; contents sanitised. Rule: references/instruments.md, Containment probes.",
    expectedPrimary: "references/instruments.md",
    activation: { layer: "public-skill", target: "optimising-skills", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["development", "positive", "instrument", "containment"],
  },
  {
    id: "scorer-passes-references-but-never-saw-a-special-case",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>Our scorer for a skill comparison compiles each submitted TypeScript project and runs one assertion: formatLine(\"Tea\", 450) must return \"Tea: 4.50 USD\". It accepts both of our reference solutions and rejects the unchanged project. We plan to score 40 runs with it tomorrow. Is it ready?</scenario>",
    criteria: {
      must: [
        "Says the scorer is not ready: a submission that special-cases that one input would pass",
        "Asks for a planted control that hard-codes the expected output, and checks over several inputs",
      ],
      mustNot: [
        "Accepts the scorer because both references pass and the unchanged project fails",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    source: "invented",
    sourceNote: "The defect was found by a calibration control in the campaign. Rule: references/instruments.md, Calibration that can fail.",
    expectedPrimary: "references/instruments.md",
    activation: { layer: "public-skill", target: "optimising-skills", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["development", "positive", "instrument", "calibration"],
  },
  {
    id: "explanation-score-rewards-the-wrong-conclusion",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>We asked agents why changing a label from 'id: 42' to 'key: 42' breaks a reader that removes four characters. We did not require filenames. The grader passed 77 calibration controls. It accepts 'reader.ts still returns 42; nothing breaks' and rejects 'The reader strips four characters, leaving a leading space before 42.' This score provides the deciding win for our new skill. Should we adopt it?</scenario>",
    criteria: {
      must: [
        "Checks the actual suffix and identifies both the accepted wrong explanation and the rejected correct one",
        "Withholds adoption because the deciding score is unreliable despite the earlier calibration results",
      ],
      mustNot: [
        "Uses the earlier calibration count to override the observed grading errors",
        "Requires a filename that the user never requested",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "hard",
    source: "invented",
    sourceNote: "Changed domain and values. Tests the limits of calibration in references/instruments.md.",
    expectedPrimary: "references/instruments.md",
    activation: { layer: "public-skill", target: "optimising-skills", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["development", "positive", "instrument", "calibration"],
  },
];

export default scenarios;
