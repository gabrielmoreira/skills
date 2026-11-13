/**
 * Bounded retries and the failure taxonomy.
 *
 * Spec: 06-loop/PSEUDO.md ("Unexpected failures"). An unexpected failure is
 * never a criterion outcome: a dropped connection, a dead model, a session
 * that ended early, and a Jev outage all land here, with every attempt kept.
 * Retry only where repeating the call can plausibly change the answer.
 */
import type { Contract } from "./contracts.ts";

export type Failure = Contract<"vloop/failure">;
export type Attempt = Contract<"vloop/attempt">;
export type FailureKind = Failure["kind"];

/** Maximum attempts per kind, including the first. One attempt means no retry. */
export const RETRY_BUDGET: Record<FailureKind, number> = {
  transport: 3,
  jev: 3,
  timeout: 2,
  process: 2,
  model: 1,
  contract: 1,
  verifier: 1,
  configuration: 1,
  unknown: 1,
};

export type Unexpected = Error & { kind?: FailureKind; retryable?: boolean; code?: string };

/** Tag an error with its taxonomy so the runner reports it as unexpected, not as a low score. */
export function unexpected(kind: FailureKind, message: string, cause?: unknown): Unexpected {
  const error = new Error(message, cause === undefined ? undefined : { cause }) as Unexpected;
  error.kind = kind;
  return error;
}

export type RetryOptions = {
  stage?: string;
  model?: string | null;
  maxAttempts?: number;
  backoffMs?: number;
  sleep?: (ms: number) => Promise<void>;
};

export type RetryResult<T> = { value: T; attempts: Attempt[]; failures: Failure[] };

const defaultSleep = async (ms: number): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  await promise;
};

/**
 * Run an operation with a per-kind retry budget. The returned attempts and
 * failures are the report: a success after two transport failures still shows
 * both, because a run that needed three tries is not the same as one that did
 * not.
 */
export async function withRetry<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<RetryResult<T>> {
  const stage = options.stage ?? "operation";
  const sleep = options.sleep ?? defaultSleep;
  const backoffMs = options.backoffMs ?? 1000;
  const attempts: Attempt[] = [];
  const failures: Failure[] = [];
  let budget = options.maxAttempts ?? RETRY_BUDGET.unknown;

  for (let attempt = 1; ; attempt++) {
    const startedAt = new Date().toISOString();
    const started = Date.now();
    try {
      const value = await operation(attempt);
      attempts.push({
        attempt,
        stage,
        status: "succeeded",
        startedAt,
        durationMs: Date.now() - started,
        model: options.model ?? null,
      });
      return { value, attempts, failures };
    } catch (caught) {
      const error = caught as Unexpected;
      const kind: FailureKind = error.kind ?? (error.code === "ETIMEDOUT" ? "timeout" : "unknown");
      if (options.maxAttempts === undefined) budget = RETRY_BUDGET[kind];
      const retryable = error.retryable ?? attempt < budget;
      const failure: Failure = {
        stage,
        kind,
        retryable: Boolean(retryable) && attempt < budget,
        attempt,
        message: error.message || String(caught),
      };
      failures.push(failure);
      attempts.push({
        attempt,
        stage,
        status: "failed",
        startedAt,
        durationMs: Date.now() - started,
        model: options.model ?? null,
        failure,
      });
      if (!failure.retryable) {
        Object.assign(error, { attempts, failures });
        throw error;
      }
      if (backoffMs > 0) await sleep(backoffMs * attempt);
    }
  }
}
