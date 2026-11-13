/**
 * Verdict shaping and the vote gate.
 *
 * Spec: AGENTS.md ("Code shape", "Jev and remote calls"). Unknown is a legal
 * value and is listed, never dropped; an instrument that has not been
 * validated cannot reach the model at all.
 */
import { FindingShape, type Verdict as VerdictDoc } from "./contracts.ts";
import type { z } from "zod";
import { INSTRUMENTS, type Instrument } from "./registry.ts";

/** One finding, typed from the contract so a producer cannot drift from it. */
export type Finding = z.infer<typeof FindingShape>;

export type VerdictOptions = {
  evidence?: string[];
  unknown?: string[];
  metadata?: Record<string, unknown>;
  /** Force the headline. Default: findings decide, and `unknown` wins over both. */
  verdict?: "clean" | "finding" | "unknown";
};

/**
 * Gate every instrument's main function. Declared and validated -> may emit
 * verdicts. Declared as screen -> may report, findings carry screen status.
 * Unvalidated or unknown name -> refused; the tool cannot reach the model.
 */
export function assertCanVote(instrument: string): Instrument {
  const entry = INSTRUMENTS[instrument];
  if (!entry) {
    const error = new Error(`instrument not declared: ${instrument}`) as Error & { code?: string };
    error.code = "INSTRUMENT_NOT_DECLARED";
    throw error;
  }
  if (entry.status !== "validated" && entry.status !== "screen") {
    const error = new Error(
      `${instrument} is "${entry.status}"; it may not vote. Validate on defect-vs-repair pairs first.`,
    ) as Error & { code?: string };
    error.code = "INSTRUMENT_NOT_VALIDATED";
    throw error;
  }
  return entry;
}

/**
 * Whether a judge model's quality scores may decide an A/B. Every model,
 * including the default `jev-latest`, decides only after its own
 * defect-vs-repair pairs mark it `validated` under `judgeModels` in the
 * registry; being the default is not evidence.
 */
export function judgeIsDecisive(model: string): boolean {
  const entry = assertCanVote("result-judging/criteria").judgeModels?.[model];
  return (
    entry?.status === "validated" && entry.development.length > 0 && entry.confirmation.length > 0
  );
}

/**
 * Shape every verdict, and gate it on the instrument in the same call.
 *
 * The instrument id is first because an instrument that has not been
 * validated must not be able to emit one at all, and taking the id separately
 * from the findings is what makes that impossible to skip. `unknown` outranks
 * findings: a check that could not decide has not found anything.
 */
export function verdict(
  instrument: string,
  findings: Finding[],
  options: VerdictOptions = {},
): VerdictDoc {
  const entry = assertCanVote(instrument);
  const unknown = options.unknown ?? [];
  return {
    verdict:
      options.verdict ??
      (unknown.length > 0 ? "unknown" : findings.length > 0 ? "finding" : "clean"),
    findings,
    evidence: options.evidence ?? [],
    unknown,
    meta: {
      ...options.metadata,
      at: new Date().toISOString(),
      instrument,
      instrumentStatus: entry.status,
    },
  };
}
