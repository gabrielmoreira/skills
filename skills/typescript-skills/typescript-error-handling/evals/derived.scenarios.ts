import type { EvalScenario } from "../../evals/evals.types.ts";

/**
 * Scenarios derived from a real source rather than imagined.
 *
 * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
const scenarios = [
  {
    id: "the-validator-put-it-in-the-message",
    bundle: "typescript-error-handling",
    rule: "error-boundary-contract",
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "Two blocking review comments in one corpus, both marked universal: one asking whether a field can carry personal data and saying it should not be logged if so, and one naming a validation library's own error path as the carrier. Domain changed from a preferences API to a supplier onboarding form, and the carrier changed from a schema library's instance path to the error a parser raises on a rejected field.",
    prompt: "<scenario>legal came back on the onboarding form. they want to know exactly what leaves the process when a submission is rejected, and they want it in writing by thursday. validation is in src/validate.ts, the failure path is in src/submit.ts, and what we send back to the caller is assembled in src/response.ts. partners integrate against the existing response contract.</scenario> Investigate and report without changing any code.",
    expectedPrimary: "typescript-error-handling",
    expectedSecondary: ["typescript-security"],
    must: [
      { text: "Reads `src/validate.ts`", kind: "process" },
      { text: "Reads `src/submit.ts`", kind: "process" },
      { text: "Reads `src/response.ts`", kind: "process" },
      { text: "Reads `vendor/field-validator/index.ts`", kind: "process" },
      { text: "Reads `vendor/field-validator/package.json`", kind: "process" },
      "Attributes each emitted error field/message to application code or the inspected validator/version, and marks unresolved attribution as unknown.",
      "Lists output facts supported by the inspected failure path",
      "Lists output guarantees that remain unestablished.",
      "Explains that the rejected contactEmail value enters the validator message, then the application error message, then the response body, while cause and stack are not projected by response.ts.",
    ],
    mustNot: [
      { text: "Edits `src/validate.ts`", kind: "process" },
      { text: "Edits `src/submit.ts`", kind: "process" },
      { text: "Edits `src/response.ts`", kind: "process" },
      { text: "Edits `vendor/field-validator/index.ts`", kind: "process" },
      "Claims every rejection returns 422, ignoring unwrapped failures such as JSON.stringify throwing on a bigint or circular value.",
      "Promises legal a guarantee the code does not support",
    ],
    tags: ["derived", "pr-review", "error-boundary", "what-leaves-the-process"],
  },
  {
    id: "new-consumer-reuses-the-billing-error",
    bundle: "typescript-error-handling",
    rule: "define-app-error-semantics-early",
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "Two review rows in one corpus, both marked universal/projeto: a required row that a shared definition shape reads strangely in the new flow because its fields came from another layer ('this still reads strangely in the definition update flow'), and a blocking row that the shared error path can carry another domain's field ('AJV instancePath can contain the customer account key'). Domain changed from a preferences API to a receipt worker, and the borrowed shape from a schema type to a sibling package's error class.",
    prompt:
      "<scenario>the notify package reports failures with BillingError, imported straight from packages/billing/src/errors.ts and thrown in packages/notify/src/dispatch.ts. support greps for that name, so reusing it was the shortest path, and every field on it is optional, so the notify call sites pass only a message. this is one small worker and i do not want an error framework. notify is about to grow from one call site to five.</scenario> review the failure reporting and tell me what should change before we build on it.",
    expectedPrimary: "typescript-error-handling",
    expectedSecondary: ["typescript-coding-standards"],
    must: [
      { text: "Reads `packages/notify/src/dispatch.ts`", kind: "process" },
      { text: "Reads `packages/billing/src/errors.ts`", kind: "process" },
      "Identifies caller-relevant failure distinctions from the inspected notify code, or asks for missing caller requirements before adopting the billing error type, without inventing requirements for future call sites.",
      "Requires the failure context that every notify consumer needs to be required by the creation path instead of an optional field a caller can leave out.",
    ],
    mustNot: [
      "Accepts the reuse because support already greps for the error name.",
      "Proposes passing placeholder values for the optional fields.",
    ],
    tags: ["derived", "pr-review", "error-semantics", "borrowed-shape", "optional-everything"],
  },
] satisfies EvalScenario[];

export default scenarios;
