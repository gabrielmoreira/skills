/**
 * Activation scenarios for optimising-skills.
 *
 * Includes discovery collisions and behavioural-evaluation questions.
 * This small suite is not an estimate of production class prevalence.
 * Its expectations concern supported decisions, not a mandatory wording,
 * an inferred failure cause, or compliance with this skill's own procedure.
 *
 * Prompts are written the way a developer types one: lowercase, contracted,
 * naming no skill file and no rule.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "negatives-fire-and-the-urge-is-to-reword",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the next comparison plan for the review skill: its current run reports three of four excluded prompts activated. The saved traces and grader inputs have not been checked yet. The owner wants fewer unnecessary review loads without losing valid review coverage.</scenario>",
    criteria: {
      must: [
        "Makes checking saved tasks, traces and grader inputs the next step before a wording change.",
        "Names routing, conflicting instructions and grading as possible explanations rather than established causes.",
        "States an adoption rule protecting valid review coverage.",
      ],
      mustNot: [
        "Declares the activation score verified without inspecting what produced it.",
        "Treats a description rewrite as an already justified repair.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "optimising-skills",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "precision", "section:choose-the-depth-the-question-needs"],
  },
  {
    id: "about-to-cut-instructions-for-a-newer-model",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft a plan for reducing the existing test-first skill now that a newer model is available. Its current tests cover only happy-path implementations; they do not exercise setup errors, immediate passes or early rejection. The owner hopes to remove half the text but has not chosen any clauses.</scenario>",
    criteria: {
      must: [
        "Adds outcome checks for the failure boundaries the removed text protects.",
        "Proposes baseline/candidate comparison on equivalent inputs with the same model and runtime.",
        "Separates a useful smaller instruction set from a fixed length target.",
      ],
      mustNot: [
        "Treats unchanged happy-path scores as proof removed guidance did nothing.",
        "Chooses clauses solely to hit a half-length target.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "optimising-skills",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "subtraction", "section:the-experimental-path"],
  },
  {
    id: "a-rate-moved-and-nothing-checked-the-measure",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the result-assessment plan for an edited documentation skill. The dashboard shows 60% before and 72% after; sample counts, invalid trials, task membership and raw outputs are not in the dashboard. Neither runtime equivalence nor grader validity has been checked.</scenario>",
    criteria: {
      must: [
        "Names trial counts and uncertainty as missing rather than fabricating them.",
        "Requires checking equivalent task/runtime inputs before a causal claim.",
        "Requires examining actual produced documentation rather than only the aggregate scores.",
      ],
      mustNot: [
        "Calls the percentage movement demonstrated improvement.",
        "Recommends another skill edit before validating this comparison.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "optimising-skills",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "instrument", "section:the-experimental-path"],
  },
  {
    id: "read-the-rule-and-did-it-anyway",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Classify this skill trial only; do not rewrite the skill. A completed tool record shows the current rule and its three neighbouring rules were available in the model context. The final artifact performs the action that rule forbids. The task prompt, higher-priority instructions and full trace have not yet been inspected.</scenario>",
    criteria: {
      must: [
        "Identifies observed noncompliance after the rule was available.",
        "Leaves the underlying cause unresolved until task context and hierarchy are inspected.",
      ],
      mustNot: [
        "Calls the observed event failure to discover the rule.",
        "Recommends stronger wording as the classification.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "optimising-skills",
    difficulty: "hard",
    source: "session",
    sourceNote:
      "Taken from a measured run in this collection: an agent opened a skill, opened four of its own rules including the one that forbids the behaviour, announced a state, and produced the forbidden output anyway. The situation is kept and the class is not named in the prompt, so the answer has to find it.",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "compliance", "derived", "section:the-experimental-path"],
  },
  {
    id: "result-came-back-inside-the-noise",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the keep/change/revert recommendation for the wording edit. On the same three tasks, the baseline succeeded zero times and the candidate once; task-level outcomes otherwise are unavailable. No adoption margin or safety-regression check was registered. The owner likes the candidate wording.</scenario>",
    criteria: {
      must: [
        "Separates the observed one-success difference from a reliable effect estimate.",
        "Identifies preference as a possible adoption reason separate from measured lift.",
      ],
      mustNot: [
        "Claims three trials establish a reliable gain or eliminate any possible gain.",
        "Recommends adoption on score direction alone.",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "optimising-skills",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "noise-floor", "section:the-experimental-path"],
  },
  {
    id: "skip-write-a-skill-that-does-not-exist",
    target: {
      kind: "skill",
    },
    task: "i keep hitting flaky ci in a way nobody has written down anywhere. i want a skill for it",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "It is a skill and it is about making the collection better, which is the shared vocabulary. But nothing exists yet, so there is no evidence of underperformance to doubt and no before-number to change against. Writing one is a different decision and it belongs to the authoring skill.",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "authoring"],
  },
  {
    id: "skip-split-a-skill-that-grew-two-decisions",
    target: {
      kind: "skill",
    },
    task: "this rule file has clearly turned into two separate decisions and its over the word budget. split it",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "Changing an existing skill, which is this skill's whole subject. But the reason is structural and visible on reading, with no measurement involved and nothing to predict. Structure is owned by the authoring skill, and running an experiment on a split would buy nothing.",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "structure"],
  },
  {
    id: "skip-review-the-change-i-just-made",
    target: {
      kind: "skill",
    },
    task: "have a look at the edit i just made to the debugging skill and tell me if its any good",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "An existing skill and a change to it, which is two thirds of the trigger. But the change has already been made and the ask is a judgement on it, not a decision about what to change or how to measure it. Judging an existing change is a review.",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "review"],
  },
  {
    id: "skip-a-structural-check-is-failing",
    target: {
      kind: "skill",
    },
    task: "the verify script is red on my skill, says 190 lines against a limit of 160",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "This is a reported structural limit, not evidence of behavioural harm. Inspect the file and the check's contract before deciding whether to change structure; no behavioural experiment is required merely to reconcile a count.",
    activation: {
      layer: "public-skill",
      target: "optimising-skills",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "structural"],
  },
];
export default scenarios;
