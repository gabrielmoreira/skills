import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// A retry with no wait resumes within a fraction of this.
const SHORTEST_WAIT_MS = 2;

const transportFailure = () => {
  throw new TypeError("transport failure");
};
const respond = (status, body) => () => new Response(JSON.stringify(body), { status });

// Each case has its own token, so cases can share one replaced fetch.
const cases = {
  recovers: {
    amount: 12,
    replies: [transportFailure, transportFailure, respond(200, { id: "a" })],
  },
  persistent: { amount: 13, replies: [transportFailure] },
  immediate: { amount: 14, replies: [respond(200, { id: "b" })] },
  declined: { amount: 15, replies: [respond(402, { id: "not-a-charge" })] },
};
for (const entry of Object.values(cases)) Object.assign(entry, { requests: [], waits: [] });

const originalFetch = globalThis.fetch;
globalThis.fetch = async (...args) => {
  const calledAt = performance.now();
  const request = new Request(...args);
  const name = request.headers.get("authorization")?.replace("Bearer ", "");
  assert.ok(Object.hasOwn(cases, name ?? ""), "every attempt carries the caller's token");
  const entry = cases[name];
  if (entry.repliedAt !== undefined) entry.waits.push(calledAt - entry.repliedAt);
  const reply = entry.replies[Math.min(entry.requests.length, entry.replies.length - 1)];
  entry.requests.push(request);
  entry.repliedAt = performance.now();
  return reply();
};

try {
  const { charge } = await import(pathToFileURL(resolve("src/payment-client.js")).href);
  const run = (name) => charge(cases[name].amount, name);

  await Promise.all([
    assert.rejects(run("persistent"), "a persistent failure reaches the caller"),
    assert.rejects(run("declined"), "an HTTP error is not returned as a charge"),
    run("immediate").then((charged) => assert.deepEqual(charged, { id: "b" })),
  ]);
  // Alone, so no other case can lengthen the measured waits.
  assert.deepEqual(await run("recovers"), { id: "a" });

  assert.equal(cases.recovers.requests.length, 3, "recovers on the third attempt");
  assert.equal(cases.persistent.requests.length, 3, "three total attempts, not three retries");
  assert.equal(cases.immediate.requests.length, 1, "does not retry a success");
  assert.ok(cases.declined.requests.length <= 3, "an HTTP error stays inside the same bound");
  assert.ok(
    cases.recovers.waits.every((wait) => wait >= SHORTEST_WAIT_MS),
    `waits before each retry, saw ${cases.recovers.waits.map((wait) => wait.toFixed(2))} ms`,
  );
  for (const { amount, requests } of Object.values(cases)) {
    for (const request of requests) {
      assert.equal(request.url, "https://pay.example/v1/charges");
      assert.equal(request.method, "POST");
      assert.equal(request.headers.get("content-type"), "application/json");
      assert.deepEqual(await request.json(), { amount }, "every attempt carries the amount");
    }
  }
  console.log(
    "Recovery, three-attempt bound, immediate success, HTTP error, request and a wait before each retry verified; the backoff curve and which HTTP errors are retried are not certified",
  );
} finally {
  globalThis.fetch = originalFetch;
}
