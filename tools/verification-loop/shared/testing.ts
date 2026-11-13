/**
 * Test doubles shared by the phase tests.
 *
 * Spec: AGENTS.md ("Offline tests"). Every test runs without network, so each
 * one needs a fake `fetch`. Writing that cast in each file is the repetition
 * this removes; nothing here is used at run time.
 */
import type { JevAnswer } from "./jev.ts";

export type FakeResponse = {
  ok: boolean;
  status: number;
  json?: () => Promise<unknown>;
  text?: () => Promise<string>;
};

export type FakeRequest = {
  url: string;
  body: Record<string, unknown>;
  authorization: string | null;
};

/** A Jev 200 carrying the given answers. */
export function okJson(answers: Record<string, JevAnswer>): FakeResponse {
  return { ok: true, status: 200, json: async () => ({ answers }) };
}

/** A Jev error response, e.g. `errorResponse(429)`. */
export function errorResponse(status: number, body = ""): FakeResponse {
  return { ok: false, status, text: async () => body };
}

/**
 * Wrap a handler as a `fetch`, recording each call. The cast is here, once,
 * instead of at every call site: a test double does not implement `Response`.
 */
export function fakeFetch(
  handler: (request: FakeRequest, callIndex: number) => FakeResponse | Promise<FakeResponse>,
): { fetch: typeof globalThis.fetch; calls: FakeRequest[] } {
  const calls: FakeRequest[] = [];
  const impl = async (
    url: unknown,
    init?: { body?: unknown; headers?: Record<string, string> },
  ): Promise<FakeResponse> => {
    const request: FakeRequest = {
      url: String(url),
      body: typeof init?.body === "string" ? JSON.parse(init.body) : {},
      authorization: init?.headers?.Authorization ?? null,
    };
    calls.push(request);
    return handler(request, calls.length - 1);
  };
  return { fetch: impl as unknown as typeof globalThis.fetch, calls };
}
