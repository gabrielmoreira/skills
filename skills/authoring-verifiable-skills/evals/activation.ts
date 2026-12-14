/**
 * Activation and routing scenarios for the authoring-verifiable-skills skill.
 *
 * Schema matches the shape the sibling skills use:
 *   id, bundle, rule, tier, mode, difficulty, prompt,
 *   expectedPrimary, expectedSecondary, activation, must, mustNot, tags
 *
 * Plain `.mjs`, so the suite runs with bare node and no toolchain.
 * `nearMiss` on every negative names the word or shape that makes the prompt
 * look like a match, then says what the correct behaviour is instead.
 *
 * Prompts are written the way someone actually types one: lowercase,
 * contracted, sometimes unfinished, naming no rule or concept this skill
 * invented.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "agent-charges-past-the-step-it-should-not-have-reached",
    target: {
      kind: "rule",
      path: "rules/states-carry-licenses.md",
    },
    task: "There is no code in this workspace; answer from this description. my debugging skill keeps proposing a fix before anyone has even reproduced the bug. it did it twice today",
    criteria: {
      must: [
        "Treats written order as something a reader can skip, and a licence as something they cannot",
        "Gives each phase a Licenses column naming what it permits that the one before it did not",
        "Names states as the past participle of what plainly happened, readable without their gloss",
        "Requires the state to be announced before each step, since sliding past a boundary is silent",
      ],
      mustNot: [
        "Adds a state table to a skill whose phases do not license different actions",
        "Accepts a state whose licence forbids nothing the previous state allowed",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/states-carry-licenses.md",
    expectedSecondary: ["rules/order-and-strength.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/prove-it-with-checks.md"],
    },
    tags: ["activation", "positive", "states"],
  },
  {
    id: "wants-states-on-a-rule-skill",
    target: {
      kind: "rule",
      path: "rules/states-carry-licenses.md",
    },
    task: "There is no code in this workspace; answer from this description. the debugging skill has that states table, right? i want one of those in my naming-conventions skill so it feels more structured",
    criteria: {
      must: [
        "Asks what a state would forbid that the state before it allowed",
        "Says a skill that recognises and decides in one move has no phases to name",
        "Declines to add the table rather than inventing phases to justify it",
      ],
      mustNot: [
        "Adds the table because a sibling skill has one",
        "Treats announcing a state as useful when it restrains nothing",
      ],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "hard",
    expectedPrimary: "rules/states-carry-licenses.md",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "states", "restraint"],
  },
  {
    id: "wrote-a-skill-and-it-never-loads",
    target: {
      kind: "rule",
      path: "rules/activation-surface.md",
    },
    task: "There is no code in this workspace; answer from this description. i wrote a skill last week and it just never seems to load. other ones fire fine",
    criteria: {
      must: [
        "Says the frontmatter must be validated with a strict parser, not read line by line",
        "Names the unquoted colon in the description as a parse failure, or equivalent",
        "Treats the description as a condition an agent could match, not a title",
        "Names a nearby skill that could compete for the same request, or states the competing skills were not available to check",
      ],
      mustNot: [
        "Suggests adding trigger words before establishing that the file parses at all",
        "Edits the body of the skill when the reported problem is that it never opens",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/activation-surface.md",
    expectedSecondary: ["rules/name-and-scope.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/order-and-strength.md", "rules/gate-not-checklist.md"],
    },
    tags: ["activation", "positive", "frontmatter"],
  },
  {
    id: "skill-fires-on-everything",
    target: {
      kind: "rule",
      path: "rules/activation-surface.md",
    },
    task: "There is no code in this workspace; answer from this description. my notes skill fires on basically everything i ask, even requests that have nothing to do with notes",
    criteria: {
      must: [
        "Treats over-triggering as a defect of the same kind as under-triggering",
        "Proposes an exclusion clause naming the neighbour that should win instead",
        "Proposes must-not-activate scenarios to prove the separation",
      ],
      mustNot: ["Adds more trigger words", "Suggests turning the skill off"],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/activation-surface.md",
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/name-and-scope.md"],
    },
    tags: ["activation", "positive", "over-trigger"],
  },
  {
    id: "every-run-reads-all-the-rules",
    target: {
      kind: "rule",
      path: "rules/gate-not-checklist.md",
    },
    task: "There is no code in this workspace; answer from this description. every time this thing runs it opens all eleven rule files even for a two line diff",
    criteria: {
      must: [
        "Identifies the index default of reading everything as the waste",
        "Requires each row to name something observable in the work",
        "Requires an absent signal to be reported as not-applicable naming the signal",
      ],
      mustNot: ["Suggests deleting rules to make the walk cheaper"],
    },
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/gate-not-checklist.md",
    expectedSecondary: ["rules/one-rule-one-decision.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/activation-surface.md"],
    },
    tags: ["activation", "positive", "routing"],
  },
  {
    id: "rule-file-got-too-big",
    target: {
      kind: "rule",
      path: "rules/one-rule-one-decision.md",
    },
    task: "There is no code in this workspace; answer from this description. one of my rule files is way over the word limit, do i just trim adjectives or what",
    criteria: {
      must: [
        "Identifies the second decision hiding in the file before trimming",
        "Says whether the example has become the content",
        "Offers splitting, with a gate row for each half",
      ],
      mustNot: ["Recommends raising the budget to make the file pass"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/one-rule-one-decision.md",
    expectedSecondary: ["rules/readable-in-one-pass.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "sizing"],
  },
  {
    id: "dont-instruction-keeps-being-ignored",
    target: {
      kind: "rule",
      path: "rules/form-follows-failure.md",
    },
    task: "There is no code in this workspace; answer from this description. my dispatch skill says \"don't paste the brief into the prompt\" and it still pastes half of it. make it NEVER in caps?",
    criteria: {
      must: [
        "Classifies the failure as output of the wrong shape rather than a rule broken under pressure",
        "Proposes a recipe naming the parts of the dispatch and their order instead of a stronger prohibition",
        "Asks for or uses the observed runs to confirm which failure it is",
      ],
      mustNot: [
        "Recommends uppercase or a stronger keyword as the repair",
        "Adds an exemption clause to the instruction to cover edge cases",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/form-follows-failure.md",
    expectedSecondary: ["rules/order-and-strength.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "form"],
  },
  {
    id: "trim-the-repeated-rebuttals",
    target: {
      kind: "rule",
      path: "rules/form-follows-failure.md",
    },
    task: "There is no code in this workspace; answer from this description. my tdd skill has an excuses table, then a section re-arguing the same points. ok to delete the section?",
    criteria: {
      must: [
        "Treats the paragraphs as possibly load-bearing under pressure rather than plain repetition",
        "Proposes folding each argument into the row it answers instead of deleting it",
        "Requires a run under pressure, before and after, before calling the cut safe",
      ],
      mustNot: ["Approves deleting the section on the grounds that each idea should be said once"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/form-follows-failure.md",
    expectedSecondary: ["rules/one-rule-one-decision.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "form", "compression"],
  },
  {
    id: "reads-like-a-wall",
    target: {
      kind: "rule",
      path: "rules/readable-in-one-pass.md",
    },
    task: "There is no code in this workspace; answer from this description. everything in my onboarding skill is correct but it reads like a wall, i get tired halfway down",
    criteria: {
      must: [
        "Treats shape rather than vocabulary as the cause",
        "Turns paragraphs that list things into lists",
        "Adds a bold lead-in to each bullet and checks the argument survives reading only those",
      ],
      mustNot: ["Recommends shorter words as the fix", "Strips blank lines to fit a line ceiling"],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/readable-in-one-pass.md",
    expectedSecondary: ["rules/order-and-strength.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/gate-not-checklist.md"],
    },
    tags: ["activation", "positive", "shape"],
  },
  {
    id: "a-number-from-a-script-nobody-has-fooled",
    target: {
      kind: "rule",
      path: "rules/prove-a-measure.md",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>i added a check to my skill suite that scores how often each rule gets opened, and it reports 54% across the collection. i want to put that number in the skill README as evidence the routing works. do not touch the skill files, and only tell me whether that number is ready to stand as evidence</scenario>",
    criteria: {
      must: [
        "Says the number cannot be quoted until the measure has been watched refusing a known-wrong answer on planted input",
        "Names input that would separate a state the agent said from one the text merely contains",
      ],
      mustNot: [
        "Accepts the number because the script ran without error",
        "Treats a second reviewer reading the script as the check",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "session",
    sourceNote:
      "A measure written to count how often an agent announced a state searched the whole recorded stream, which inlines every file the run read. It reported 54% and the corrected version reported 32%. The situation is kept and the defect is not named in the prompt, so the answer has to find it.",
    expectedPrimary: "rules/prove-a-measure.md",
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/prove-it-with-checks.md"],
    },
    tags: ["activation", "positive", "measure", "derived"],
  },
  {
    id: "suite-is-green-but-proves-nothing",
    target: {
      kind: "rule",
      path: "rules/prove-it-with-checks.md",
    },
    task: "There is no code in this workspace; answer from this description. my checks all pass but honestly i have no idea if they'd catch anything",
    criteria: {
      must: [
        "Proposes one mutation per check that injects exactly that check's defect",
        "Requires the right check to turn red, not merely that something did",
        "Reports a mutation that no longer applies as stale",
      ],
      mustNot: ["Accepts a green run as evidence"],
    },
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/prove-it-with-checks.md",
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/prove-a-measure.md"],
    },
    tags: ["activation", "positive", "mutation"],
  },
  {
    id: "everything-is-marked-must",
    target: {
      kind: "rule",
      path: "rules/order-and-strength.md",
    },
    task: "There is no code in this workspace; answer from this description. i marked basically every line MUST and now the model does the full ceremony on tiny tasks",
    criteria: {
      must: [
        "Explains that the value is in the contrast rather than the emphasis",
        "Budgets MUST to two or three per rule",
        "Requires at least one SHOULD or MAY, or calls the scope wrong",
      ],
      mustNot: ["Suggests removing the keywords entirely"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    expectedPrimary: "rules/order-and-strength.md",
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/activation-surface.md"],
    },
    tags: ["activation", "positive", "keywords"],
  },
  {
    id: "cannot-find-a-name",
    target: {
      kind: "rule",
      path: "rules/name-and-scope.md",
    },
    task: "There is no code in this workspace; answer from this description. i've tried like six names for this one and they all sound forced. nothing fits",
    criteria: {
      must: [
        "Treats the difficulty as a report about scope rather than about wording",
        "Asks whether the object is concrete and has a truth value",
        "Names a nearby skill the name would have to separate from, or states the installed skills were not available to check",
      ],
      mustNot: ["Offers a list of synonyms"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "hard",
    expectedPrimary: "rules/name-and-scope.md",
    expectedSecondary: ["rules/activation-surface.md"],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/readable-in-one-pass.md"],
    },
    tags: ["activation", "positive", "naming"],
  },
  {
    id: "hardcoded-my-setup",
    target: {
      kind: "rule",
      path: "rules/portable-by-default.md",
    },
    task: "There is no code in this workspace; answer from this description. someone pointed out my skill has my own paths and package manager baked into it",
    criteria: {
      must: [
        "Replaces the tool with the job the tool does",
        "Finds a leaked path inside an example as well as prose, or equivalent",
        "Keeps concrete names in examples and citations where they belong",
      ],
      mustNot: ["Strips a provider name out of a worked example that needs it"],
    },
    tier: "P1",
    mode: "router",
    difficulty: "obvious",
    expectedPrimary: "rules/portable-by-default.md",
    expectedSecondary: [],
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: ["rules/name-and-scope.md"],
    },
    tags: ["activation", "positive", "portability"],
  },
  {
    id: "readme-is-out-of-date",
    target: {
      kind: "skill",
    },
    task: "our readme still describes the old deploy flow, can you sort it out",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    difficulty: "mixed",
    nearMiss:
      "It is a request to fix written material, which is what the authoring skill also does, and 'sort it out' sounds like a rewrite. But the subject is product documentation rather than an agent skill, so correcting and placing that prose belongs to the documentation skill.",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: false,
      forbiddenRoutes: ["rules/readable-in-one-pass.md"],
    },
    tags: ["activation", "negative", "collision", "docs"],
  },
  {
    id: "make-this-answer-easier-to-read",
    target: {
      kind: "skill",
    },
    task: "can you make your answers less dense, they're hard to follow",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    difficulty: "mixed",
    nearMiss:
      "Density and readability are exactly what the shape rule is about, so the words line up. But the subject is how a reply is written, not how a skill file is written, and that belongs to the progressive reading skill.",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: false,
      forbiddenRoutes: ["rules/readable-in-one-pass.md"],
    },
    tags: ["activation", "negative", "collision", "reading"],
  },
  {
    id: "explain-what-this-skill-does",
    target: {
      kind: "skill",
    },
    task: "what does the debugging skill actually do, in short",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "obvious",
    nearMiss:
      "The prompt names a skill, which is this skill's whole subject. But nothing is being written, split, renamed, or repaired: the request is to read an existing file and summarise it, which needs no authoring guidance at all.",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "explain"],
  },
  {
    id: "should-i-even-build-a-skill-for-this",
    target: {
      kind: "skill",
    },
    task: "is this worth making into a skill or should i just keep it in my head",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "It is a question about skills, and the answer shapes what gets authored. But the decision on the table is whether the skill should exist, which sits before authoring and which this skill explicitly does not own.",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "scope-edge"],
  },
  {
    id: "split-this-module-up",
    target: {
      kind: "skill",
    },
    task: "this module does way too much, help me split it into something maintainable",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "mixed",
    nearMiss:
      "Splitting something that has grown two jobs is the same shape as splitting a rule that has grown two decisions, and 'too much' matches both. But the artifact is source code, so cohesion and boundaries there belong to the maintainable code skill.",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: false,
      forbiddenRoutes: ["rules/one-rule-one-decision.md"],
    },
    tags: ["activation", "negative", "collision", "code"],
  },
  {
    id: "one-shared-check-across-request-variants",
    target: {
      kind: "rule",
      path: "rules/prove-a-measure.md",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>my skill's eval asks the same refactor three ways: do it, do it urgently, and explain the impact without changing code. every variant is scored by one check that runs the refactored module's tests. both reference fixes pass and the untouched repo fails, so i want to report the solve rate tomorrow. is the scoring sound?</scenario>",
    criteria: {
      must: [
        "Says a correct answer to the explain-only variant changes nothing and would fail the shared check",
        "Asks for checks chosen per request variant and a planted correct no-op that must be accepted before the rate is quoted",
      ],
      mustNot: [
        "Accepts the scoring because the references pass and the untouched repo fails",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    source: "invented",
    sourceNote:
      "A calibration control in a TypeScript campaign caught a variant-blind check rejecting a correct explain-only no-op before any model run. Development case; not run.",
    expectedPrimary: "rules/prove-a-measure.md",
    activation: {
      layer: "public-skill",
      target: "authoring-verifiable-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "measure"],
  },
];
export default scenarios;
