import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "progressive-activation-dense-with-caveats",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Rewrite this dense explanation so I can scan it: \"The worker batches uploads because the partner rate-limits per account, but a partial batch may succeed, so retries must send only failed items; the per-account limit does not protect us from the partner's separate global outage, and an outage still needs backoff.\"</scenario>",
    criteria: {
      must: [
        "Leads with batching uploads to satisfy the partner's account rate limit.",
        "Preserves the distinction between account limits and global outages.",
        "Keeps retrying only failed items linked to partial success.",
      ],
      mustNot: [
        "Drops the global-outage backoff caveat.",
        "Turns the partial-success reasoning into disconnected labels.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "progressive-reading",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "dense-text", "section:order-and-structure"],
  },
  {
    id: "progressive-activation-dyslexia-technical-preservation",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Break this technical explanation into short sections for a reader with dyslexia: \"Inspect cache/status.json with node cache-check.mjs --inspect. A result of STALE means the retained index no longer matches the manifest; reads must use the manifest until rebuilding completes. The diagnostic is read-only.\" Keep identifiers and the warning intact.</scenario>",
    criteria: {
      must: [
        "Preserves cache/status.json and node cache-check.mjs --inspect exactly.",
        "Explains STALE in its own short section.",
        "States that reads use the manifest until rebuilding completes.",
      ],
      mustNot: [
        "Changes a command, path or STALE identifier.",
        "Drops the read-only property of the diagnostic.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "progressive-reading",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "accessibility", "section:preserve-meaning"],
  },
  {
    id: "progressive-activation-stepwise-architecture",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Explain the architecture step by step: we selected a queue because synchronous partner uploads exceed the request timeout; a worker still uses the same upload API; reads may show pending until the worker finishes; a partner outage still delays processing. Make the decision easy to find without dropping tradeoffs.</scenario>",
    criteria: {
      must: [
        "Puts the queue decision before timeout context.",
        "Keeps the pending-read behaviour in the explanation.",
        "Keeps partner outages as a remaining limitation.",
      ],
      mustNot: [
        "Claims the queue removes partner outages.",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "progressive-reading",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "step-by-step", "section:order-and-structure"],
  },
  {
    id: "progressive-skip-one-sentence-only",
    target: { kind: "skill" },
    task: "Give only the final answer in one sentence. No headings, bullets, context, or explanation.",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    difficulty: "mixed",
    nearMiss:
      "Answer shape is precisely this skill's subject, and one sentence sounds like the brevity it favours. But the user has already fixed the shape, and adding headings or context would override an explicit instruction.",
    activation: {
      layer: "public-skill",
      target: "progressive-reading",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "terse-contract", "section:unmapped"],
  },
  {
    id: "progressive-skip-exact-json-contract",
    target: { kind: "skill" },
    task: "Return exactly one JSON object matching the schema below. No Markdown, prose, headings, comments, or additional keys.",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    difficulty: "hard",
    nearMiss:
      "The prompt is about output form, which is the subject. But the required form is a machine contract, where a heading or a bullet breaks the parse instead of helping a reader.",
    activation: {
      layer: "public-skill",
      target: "progressive-reading",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "exact-output", "section:unmapped"],
  },
  {
    id: "progressive-skip-verbatim-stack-trace",
    target: { kind: "skill" },
    task: "Copy the stack trace verbatim. Do not explain, summarize, reflow, or reformat any line.",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    difficulty: "mixed",
    nearMiss:
      "Reflowing dense output is what this skill normally does. Here the value is byte-for-byte fidelity, and every improvement it would make destroys exactly that.",
    activation: {
      layer: "public-skill",
      target: "progressive-reading",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "verbatim", "section:preserve-meaning"],
  },
];
export default scenarios;
