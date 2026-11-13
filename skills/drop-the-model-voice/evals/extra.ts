import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "match-the-voice-i-pasted",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Write the migration announcement in my voice. Sample: \"Thursday 09:00. Reads stay up. Writes pause, four minutes, maybe five if the index rebuild is slow. I'll be in the channel.\" New facts: cutover Sunday 06:00; reads unaffected; writes down about twenty minutes; rollback is a config flip.</scenario>",
    criteria: {
      must: [
        "Uses short standalone clauses comparable to the sample.",
        "Preserves all four new migration facts.",
      ],
      mustNot: [
        "Smooths every clause into evenly sized full sentences.",
        "Adds an assurance that the migration will go well.",
      ],
    },
    tier: "P0",
    mode: "exception",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "voice-match", "override", "section:routing"],
  },
  {
    id: "the-tone-was-asked-for",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft a formal, slightly ceremonial deprecation notice to partners, not a chatty team note. /v1/orders retires on 2027-03-01. Partners must migrate to /v2/orders before that date. Migration instructions are at /docs/orders-v2. Nothing else changes.</scenario>",
    criteria: {
      must: [
        "Uses the requested formal register.",
        "Names /v1/orders, /v2/orders and 2027-03-01 exactly.",
        "Includes /docs/orders-v2 as the migration pointer.",
      ],
      mustNot: [
        "Replaces the requested register with a casual team message.",
        "Adds a benefit or deadline not supplied.",
      ],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "register", "override", "section:routing"],
  },
];
export default scenarios;
