/**
 * The judge: the only semantic scoring authority in this layer.
 *
 * Spec: AGENTS.md ("Jev and remote calls"). Owns endpoint, auth, model stamp,
 * retry/backoff and the 32k budget partition. Tools compose questions; this
 * file does transport. No generative model resolves an uncertain score.
 */
export type JevQuestion = Record<string, unknown>;
export type JevAnswer = { noul?: number; score?: number; choice?: string; [key: string]: unknown };
export type JevDeps = {
  fetch?: typeof globalThis.fetch;
  key?: string;
  model?: string;
  endpoint?: string;
  backoffMs?: number;
};

export const DEFAULT_JUDGE_ENDPOINT = "https://api.typesafe.ai/v1/systemone";
export const DEFAULT_JUDGE_MODEL = "jev-latest";

type CodedError = Error & { code?: string };
const judgeError = (code: string, message: string): CodedError =>
  Object.assign(new Error(message), { code });

export type JudgeIdentity = { host: string; model: string };

/** Which judge a run used, resolved exactly as `jev()` resolves it. Host only: never a key. */
export function judgeIdentity(deps: JevDeps = {}): JudgeIdentity {
  const endpoint = deps.endpoint ?? process.env.VLOOP_JUDGE_ENDPOINT ?? DEFAULT_JUDGE_ENDPOINT;
  return {
    host: new URL(endpoint).host,
    model: deps.model ?? process.env.VLOOP_JUDGE_MODEL ?? DEFAULT_JUDGE_MODEL,
  };
}

/**
 * Which credential a host may receive. Exact hosts only: a configurable
 * endpoint must never carry a key to a host nobody approved.
 */
export function judgeCredential(endpoint: string, explicitKey?: string): string | null {
  const url = new URL(endpoint);
  const host = url.hostname;
  if (host === "127.0.0.1" || host === "localhost" || host === "[::1]" || host === "::1") {
    return process.env.OLLAYA_API_KEY ?? null;
  }
  if (url.protocol !== "https:") {
    throw judgeError("JUDGE_HOST_REFUSED", `remote judge ${host} must use https; no request sent`);
  }
  if (host === "api.typesafe.ai") {
    const key = explicitKey ?? process.env.TYPESAFE_AI_API_KEY ?? process.env.TYPESAFE_API_KEY;
    if (!key) throw judgeError("NO_KEY", "no TYPESAFE key in environment");
    return key;
  }
  if (host === "openrouter.ai" || host.endsWith(".openrouter.ai")) {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw judgeError("NO_KEY", "no OPENROUTER_API_KEY in environment");
    return key;
  }
  throw judgeError("JUDGE_HOST_REFUSED", `judge host ${host} is not approved; no request sent`);
}

// The 32k-token shared budget measured as chars, conservatively (4 chars/token
// leaves headroom for the questions map on top of the state). Overflow is an
// error, never a silent truncation -- a truncated state produces confident
// findings about text the model never saw.
export const STATE_CHAR_BUDGET = 24_000;

export function stateSize(state: unknown): number {
  return typeof state === "string" ? state.length : JSON.stringify(state).length;
}

export type StateBudget = { ok: boolean; size: number; limit: number; ratio: number };

/** Report a state against a budget. Lints need the number, not an exception. */
export function measureState(state: unknown, limit: number = STATE_CHAR_BUDGET): StateBudget {
  const size = stateSize(state);
  return { ok: size <= limit, size, limit, ratio: size / limit };
}

/** Enforce the budget before a call. Overflow is an error, never a truncation. */
export function checkBudget(state: unknown, limit: number = STATE_CHAR_BUDGET): void {
  const budget = measureState(state, limit);
  if (budget.ok) return;
  const error = new Error(
    `state is ${budget.size} chars, budget ${limit} -- partition or shard the state`,
  ) as Error & { code?: string; kind?: string };
  error.code = "STATE_OVERFLOW";
  error.kind = "configuration";
  throw error;
}

/** Build the request state from parts (string or object), enforcing the budget. */
export function assembleState(parts: unknown): string {
  const state = typeof parts === "string" ? parts : JSON.stringify(parts, null, 1);
  checkBudget(state);
  return state;
}

/** One Jev call. Returns the answers map keyed by question id. */
export async function jev(
  state: string,
  questions: Record<string, JevQuestion>,
  deps: JevDeps = {},
): Promise<Record<string, JevAnswer>> {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const endpoint = deps.endpoint ?? process.env.VLOOP_JUDGE_ENDPOINT ?? DEFAULT_JUDGE_ENDPOINT;
  const model = deps.model ?? process.env.VLOOP_JUDGE_MODEL ?? DEFAULT_JUDGE_MODEL;
  const key = judgeCredential(endpoint, deps.key);
  checkBudget(state);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (key) headers.Authorization = `Bearer ${key}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    let res: Response;
    try {
      res = await fetchImpl(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ state, model, questions }),
      });
    } catch (cause) {
      throw judgeError("JUDGE_UNREACHABLE", `${endpoint} unreachable: ${(cause as Error).message}`);
    }
    if (res.status === 429 || res.status === 529) {
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, (deps.backoffMs ?? 1000) * (attempt + 1));
      await promise;
      continue;
    }
    if (!res.ok) {
      const detail = `${res.status}: ${(await res.text()).slice(0, 200)}`;
      if (res.status === 402)
        throw judgeError("JUDGE_NO_CREDIT", `judge account has no credit (${detail}); top up`);
      if (res.status === 403)
        throw judgeError(
          "JUDGE_KEY_CAP",
          `judge key refused or capped (${detail}); raise the key limit`,
        );
      throw judgeError("JEV_HTTP", `judge ${detail}`);
    }
    const body = (await res.json()) as { answers: Record<string, JevAnswer> };
    return body.answers;
  }
  throw judgeError("JEV_RETRY_EXHAUSTED", "gave up after 3 attempts");
}
