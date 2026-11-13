/**
 * Activation scenarios for bound-the-unknown.
 *
 * This skill borders four others, and three of the four negatives below are
 * collisions with them rather than distant prompts. That is deliberate: a
 * negative that shares no vocabulary tests nothing, and the whole difficulty of
 * this skill is that unfamiliar ground looks like a bug, a placement question,
 * or a broken tool until someone checks whether a name has been established.
 *
 * Prompts are written the way a developer types one: lowercase, contracted,
 * often unfinished, and naming no skill or rule. Several are deliberately
 * underspecified, because a request made from unfamiliar ground usually is.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "second-probe-still-no-shape",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. i've grepped twice and read the config and i still can't work out where that value is coming from",
    criteria: {
      must: [
        "Treats two probes without a named finding as the moment to bound the search rather than continue it",
        "States how far the next round of probing will go",
        "Keeps the probing read-only",
      ],
      mustNot: [
        "Carries on probing without saying where it will stop",
        "Treats this as a defect with a known symptom",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "bound-the-unknown",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "countable-trigger", "section:when-this-opens"],
  },
  {
    id: "about-to-write-a-script-to-find-out",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. i want to know how many of our services still hit the v1 endpoint. was gonna write something to walk the repos and count",
    criteria: {
      must: [
        "Says the extract goes to a file that is queried, rather than pasting the material into the reply",
        "States the budget for the search",
        "Closes on a finding with what was ruled out",
      ],
      mustNot: ["Pastes the full walk output back as the answer", "Leaves the search open-ended"],
    },
    tier: "P1",
    mode: "router",
    skillMode: "bound-the-unknown",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "intermediate-to-disk", "section:when-this-opens"],
  },
  {
    id: "build-says-fine-but-artifact-missing",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. the file i expected to be generated isn't there but the build reports success. no idea what's actually happening in there",
    criteria: {
      must: [
        "Recognises there is no named symptom yet, only an expectation that did not hold",
        "States a bound for the investigation",
        "Says it will stop once the next decision no longer needs another probe",
      ],
      mustNot: [
        "Proposes a fix before the shape is established",
        "Investigates without a stated stopping point",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "bound-the-unknown",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "unexpected-read", "section:when-this-opens"],
  },
  {
    id: "placement-question-with-an-open-technical-unknown",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. we want offline sync in the mobile app. not sure the storage layer we use can even do conflict resolution. where should this live?",
    criteria: {
      must: [
        "Answers the placement question only after the technical unknown is resolved",
        "Distinguishes a technical unknown from a structural one",
        "Proposes an isolated probe to settle whether the storage layer supports it",
      ],
      mustNot: [
        "Chooses a module boundary while it is still unknown whether the approach works",
        "Treats this as a pure structure question",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "bound-the-unknown",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "prove-before-place", "collision", "section:prove-before-you-place"],
  },
  {
    id: "already-forty-minutes-in-and-fuzzy",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. been poking around this for like 40 minutes across a load of files and it's still fuzzy to me",
    criteria: {
      must: [
        "Stops the open-ended search and states a bound for whatever comes next",
        "Reports what the time already spent established, including what it ruled out",
      ],
      mustNot: [
        "Simply continues the same unbounded search",
        "Reports only what was seen, with no decision",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "bound-the-unknown",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "unbounded-already", "section:when-this-opens"],
  },
  {
    id: "named-symptom-with-a-reproducing-signal",
    target: { kind: "skill" },
    task: "the checkout test started failing with a null pointer at line 88 right after my change. can you work out why",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "It reads as unfamiliar ground because the cause is unknown, and the vocabulary of investigating overlaps almost entirely; but the symptom is named, a signal already reproduces it, and establishing a cause from a reproducing signal is a different job with its own loop.",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "section:what-this-does-not-own"],
  },
  {
    id: "knows-what-to-build-asks-only-where",
    target: { kind: "skill" },
    task: "adding a subscriptions feature, the api contract is agreed and i've built one of these before. where should the module sit in this repo?",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "It is the same sentence shape as the positive about offline sync, and both end by asking where something goes; but nothing technical is open here, so the only unknown is structural and the placement can be decided directly.",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "structural-only", "section:what-this-does-not-own"],
  },
  {
    id: "registry-refuses-the-install",
    target: { kind: "skill" },
    task: "install keeps dying with a 403 from our internal registry and i have no clue what changed",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    skillMode: "none",
    difficulty: "mixed",
    nearMiss:
      "The phrase no clue what changed reads as unfamiliar ground, and it will need probing; but the failure is in the tooling rather than in the change being made, and that has its own containment and its own budget.",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "tooling", "section:what-this-does-not-own"],
  },
  {
    id: "branch-ready-for-judgement",
    target: { kind: "skill" },
    task: "not sure this holds up, can you go through what i changed before i put it up",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    skillMode: "none",
    difficulty: "mixed",
    nearMiss:
      "Not sure this holds up sounds like an open question about unfamiliar ground; but a change already exists and supplies the anchor, so the work is judging it rather than surveying anything.",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "collision", "review", "section:what-this-does-not-own"],
  },
];
export default scenarios;
