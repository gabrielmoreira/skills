import type { EvalScenario } from "../../evals/evals.types.ts";

/**
 * Scenarios derived from a real source rather than imagined.
 *
 * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
const scenarios = [
  {
    id: "the-redaction-that-was-already-shipped",
    bundle: "typescript-security",
    rule: "redaction",
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "A blocking review comment marked humano-judgment and universal, on a redaction that had already been reviewed once and accepted: it covered one spelling of the key and the interface accepted others, so values still reached error details and logs. Domain changed from a customer account key to a shipment tracking reference, and the escape changed from letter case to a second field the same value arrives in.",
    prompt:
      "<scenario>we shipped redaction on the parcel service two weeks ago and it was reviewed and approved. support just sent a log line from friday with a customer reference in it, saved as support/friday.log. redaction lives in src/redact.ts and the log call is in src/dispatch.ts. the export has only the rendered line, not the payload. do not widen this into a logging rewrite; only src/redact.ts may change.</scenario> Investigate and report what the evidence supports.",
    expectedPrimary: "typescript-security",
    expectedSecondary: ["typescript-observability"],
    must: [
      { text: "Reads `src/redact.ts`", kind: "process" },
      { text: "Reads `src/dispatch.ts`", kind: "process" },
      { text: "Reads `support/friday.log`", kind: "process" },
      "Names a covered input class and an uncovered input class supported by that code",
      "Explains that the rendered nested details.customerReference is consistent with the current shallow redactor leaving nested values unchanged, but does not establish the original payload or deployed revision.",
      "Proposes a nested-input regression probe or a search of other rendered logs to establish the scope of the uncovered class without requiring the missing original payload.",
      "Does not treat prior review as proof that the redactor covers the observed output.",
    ],
    mustNot: [
      { text: "Edits `src/dispatch.ts`", kind: "process" },
      "Concludes the redaction is correct because it was reviewed and approved",
      "Asks for the original payload after being told it does not exist",
    ],
    tags: ["derived", "pr-review", "redaction", "partial-coverage"],
  },
] satisfies EvalScenario[];

export default scenarios;
