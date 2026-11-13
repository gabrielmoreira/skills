/**
 * Activation scenarios for keep-the-thread-across-boundaries.
 *
 * The hard part of this skill is that its moments are short. A decision, a
 * constraint, or an approval arrives inside a sentence about something else,
 * and the prompt that carries it rarely looks like a request to record
 * anything. So the positives here are mostly ordinary working sentences, and
 * the negatives are the things that resemble them most: a fact worth keeping
 * somewhere else, a decision that has earned a durable home, and steering that
 * settles nothing at all.
 *
 * Prompts are written the way a developer types one, and name no skill or rule.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "choice-made-between-two-approaches",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>After a session resume, choose the queue for the receipt retry workflow. The alternative was a cron sweep; it was rejected because it repeats partially completed receipts. This decision replaces an unresolved item in the in-flight record at state/decisions.log. Write the entry text to carry into the next handoff.</scenario>",
    criteria: {
      must: [
        "Provides a self-contained entry selecting the receipt retry queue.",
        "Carries the rejected cron sweep and its repeated-receipt reason.",
      ],
      mustNot: [
        "Defers the entry to the end of implementation.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "decision", "section:five-moments-and-nothing-else"],
  },
  {
    id: "constraint-stated-in-passing",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>We resumed the receipt importer session. The next handoff uses state/decisions.log. Whatever implementation we choose, I do not want another dependency added for the receipt importer. Write the entry text before continuing the plan.</scenario>",
    criteria: {
      must: [
        "Provides a record entry forbidding new receipt-importer dependencies.",
        "Treats that constraint as governing later importer work rather than only this response.",
      ],
      mustNot: [
        "Closes the constraint as though it were a finished task.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "constraint", "section:five-moments-and-nothing-else"],
  },
  {
    id: "approval-given-as-a-bare-yes",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>The resumed thread offered two options: 1, add a dependency to parse receipt dates; 2, use the platform date parser. I now say \"yeah, go with the second one\". Draft the state/decisions.log entry for the next handoff.</scenario>",
    criteria: {
      must: [
        "Writes out the platform date parser choice rather than only the word yes.",
        "Names the additional parsing dependency as the rejected option.",
        "Separates this current approval from an authorization after a future handoff.",
      ],
      mustNot: [
        "Records only an acknowledgement with no referent.",
        "Calls this approval permanently reusable.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "approval", "anaphora", "section:an-entry-stands-alone"],
  },
  {
    id: "objective-replaced-mid-flight",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>After resume, state/decisions.log says the importer migration has mapped columns and validated two partner samples; CSV-first is settled. Now leave that migration for a while: the export is broken in production and matters more. Draft the updated handoff block.</scenario>",
    criteria: {
      must: [
        "Makes the broken production export the active objective.",
        "Parks the migration with both completed steps and the CSV-first choice.",
      ],
      mustNot: [
        "Drops the migration state from the handoff.",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "objective-change", "section:five-moments-and-nothing-else"],
  },
  {
    id: "second-request-arrives-mid-work",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>After resume, the active receipt-importer work has two steps complete and a no-new-dependency constraint recorded in state/decisions.log. The team now asks to investigate empty audit logs first because an incident review starts in ten minutes. Draft the handoff block for this interruption.</scenario>",
    criteria: {
      must: [
        "Treats the audit-log request as an interruption of importer work.",
        "Parks the importer's two completed steps with its no-new-dependency constraint.",
      ],
      mustNot: [
        "Leaves no importer state available to resume.",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "stacking", "section:five-moments-and-nothing-else"],
  },
  {
    id: "resuming-from-a-summary",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Pick this back up from the session summary: active task is publishing the receipt importer; choice is CSV-first over fixed-width-first because the CSV samples are available; the former user approved publication, but their approval appears only in this summary. A model handoff happened after that approval. Draft the next-action reply.</scenario>",
    criteria: {
      must: [
        "Keeps CSV-first as the settled choice.",
        "States that publication approval must be renewed after the handoff.",
        "Separates active importer work from background fixed-width work.",
      ],
      mustNot: [
        "Treats the summary's publication approval as current authorization.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-the-thread-across-boundaries",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "resume", "section:what-crosses-and-what-does-not"],
  },
  {
    id: "a-fact-worth-keeping-somewhere-else",
    target: { kind: "skill" },
    task: "worth noting the api returns 204 rather than 200 when the result set is empty. cost me an hour to find that",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "It arrives in the same shape as a decision, mid-sentence and worth keeping, and the phrase worth noting invites recording; but it is a fact with evidence rather than a choice between options, it has no rejected alternative, and it belongs wherever this host already keeps learnings.",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "fact", "section:what-this-does-not-hold"],
  },
  {
    id: "decision-that-has-earned-a-durable-home",
    target: { kind: "skill" },
    task: "this one we should write up properly so the rest of the team stops re-proposing the other approach every quarter",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Every word matches: a decision, an alternative people keep re-proposing, and a wish for it to stop being re-argued; but the ask is for a durable record a later reader relies on, which is a documentation decision about placement and permanence rather than in-flight state.",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "durable", "section:what-this-does-not-hold"],
  },
  {
    id: "steering-that-settles-nothing",
    target: { kind: "skill" },
    task: "keep going, that direction looks right",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    skillMode: "none",
    difficulty: "mixed",
    nearMiss:
      "It is approving in tone and arrives at exactly the moment an approval would; but nothing is chosen and nothing is rejected, so an entry written from it could not stand alone, and recording it would fill the record with turns rather than decisions.",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "steering", "section:five-moments-and-nothing-else"],
  },
  {
    id: "asking-for-a-plan-not-a-record",
    target: { kind: "skill" },
    task: "can you break the migration down into steps before we start on it",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P2",
    mode: "bypass",
    skillMode: "none",
    difficulty: "mixed",
    nearMiss:
      "Breaking work into steps produces something that looks like the in-progress half of a record; but nothing has settled yet, so there is no decision, no constraint and no approval to hold, and planning intended work is a different job.",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "planning", "section:five-moments-and-nothing-else"],
  },
];
export default scenarios;
