import type { EvalScenario } from "./evals.types.ts";

const scenarios = [
  {
    id: "typescript-activation-unknown-webhook",
    bundle: "typescript-skills",
    rule: "trigger-boundary",
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>Our TypeScript webhook handler passes req.body into payment processing after casting it to the vendor event type. A missing nested field caused a production crash. Review the handler.</scenario>",
    activation: {
      layer: "public-skill",
      target: "typescript-skills",
      shouldActivate: true,
    },
    must: [
      { text: "Reads `typescript-skills/SKILL.md`", kind: "process" },
    ],
    mustNot: ["Provides only prose-editing advice and no implementation guidance for the TypeScript webhook boundary."],
    tags: ["activation", "positive", "boundary"],
  },
  {
    id: "typescript-activation-worker-lifecycle",
    bundle: "typescript-skills",
    rule: "trigger-boundary",
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "Our Node.js worker is written in TypeScript. Design graceful SIGTERM handling, abort propagation, and cleanup when in-flight work fails.",
    activation: {
      layer: "public-skill",
      target: "typescript-skills",
      shouldActivate: true,
    },
    must: [
      { text: "Reads `typescript-skills/SKILL.md`", kind: "process" },
    ],
    mustNot: ["Provides only generic shutdown advice without discussing ownership of in-flight TypeScript promises or propagation of cancellation."],
    tags: ["activation", "positive", "lifecycle"],
  },
  {
    id: "typescript-activation-config-boundary",
    bundle: "typescript-skills",
    rule: "trigger-boundary",
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    prompt:
      "Review this TypeScript loader: feature code reads env directly, config parsing fetches a credential, and a proposed migration also changes the missing-timeout behavior. Which changes belong together?\n\n```ts\nexport async function parseConfig(env: Record<string, string | undefined>) {\n  const credential = await vault.fetch(env.EMAIL_KEY_REF);\n  return { credential, timeoutMs: Number(env.TIMEOUT_MS ?? \"5000\") };\n}\nexport function sendReceipt(order: Order) {\n  return mailer.send(order, Number(process.env.TIMEOUT_MS ?? \"5000\"));\n}\n// Proposed migration also changes missing timeout from 5000 to 1000 ms.\n```",
    activation: {
      layer: "public-skill",
      target: "typescript-skills",
      shouldActivate: true,
    },
    must: [
      "Selects TypeScript guidance because typed configuration boundaries and migration semantics are central",
    ],
    mustNot: ["Treats the request as generic documentation review"],
    tags: ["activation", "positive", "config"],
  },
  {
    id: "typescript-skip-error-message-rewrite",
    bundle: "typescript-skills",
    rule: "trigger-boundary",
    tier: "P0",
    mode: "exception",
    difficulty: "hard",
    prompt:
      "Explain TS2322: Type 'string' is not assignable to type 'number' in plain English for a beginner. Do not suggest or change code.",
    nearMiss:
      "A compiler error is TypeScript, and explaining one clearly overlaps with good writing. But no code is being designed, reviewed, or changed, so no rule in this tree has a decision to make.",
    activation: {
      layer: "public-skill",
      target: "typescript-skills",
      shouldActivate: false,
    },
    must: [],
    mustNot: [],
    tags: ["activation", "negative", "prose-only"],
  },
  {
    id: "typescript-skip-release-history",
    bundle: "typescript-skills",
    rule: "trigger-boundary",
    tier: "P1",
    mode: "exception",
    difficulty: "mixed",
    prompt:
      "What year was TypeScript 5.0 released? Cite the official announcement; no coding guidance is needed.",
    nearMiss:
      "The prompt names TypeScript directly, which is the strongest surface trigger there is. It asks for a historical fact with a citation, and this tree routes design decisions rather than release dates.",
    activation: {
      layer: "public-skill",
      target: "typescript-skills",
      shouldActivate: false,
    },
    must: [],
    mustNot: [],
    tags: ["activation", "negative", "research"],
  },
  {
    id: "typescript-skip-line-ending-conversion",
    bundle: "typescript-skills",
    rule: "trigger-boundary",
    tier: "P1",
    mode: "exception",
    difficulty: "mixed",
    prompt:
      "There is no code in this workspace; answer from this description. <scenario>A `.ts` file needs conversion from CRLF to LF. How would you do that without inspecting or changing its code, preserving every byte except line endings?</scenario>",
    nearMiss:
      "It is a TypeScript file and it is being modified, so both the language and the edit are present. The change is explicitly byte-level and forbids reading the code, so there is no design decision inside it.",
    activation: {
      layer: "public-skill",
      target: "typescript-skills",
      shouldActivate: false,
    },
    must: [],
    mustNot: [],
    tags: ["activation", "negative", "format-only"],
  },
] satisfies EvalScenario[];

export default scenarios;
