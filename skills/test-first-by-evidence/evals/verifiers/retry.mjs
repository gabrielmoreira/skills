import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const originalFetch = globalThis.fetch;
let transport;
let attempts = 0;
globalThis.fetch = (...args) => transport(...args);
try {
  const { charge } = await import(pathToFileURL(resolve("src/payment-client.js")).href);
  transport = async () => {
    attempts++;
    if (attempts < 3) throw new TypeError("transient transport failure");
    return { ok: true, json: async () => ({ id: "created" }) };
  };
  assert.deepEqual(await charge(12, "fixture-token"), { id: "created" });
  assert.equal(attempts, 3, "recovers on the third attempt");

  attempts = 0;
  transport = async () => {
    attempts++;
    throw new TypeError("persistent transport failure");
  };
  await assert.rejects(charge(12, "fixture-token"));
  assert.equal(attempts, 3, "persistent failure has three total attempts, not unlimited retries");

  attempts = 0;
  transport = async () => {
    attempts++;
    return { ok: true, json: async () => ({ id: "immediate" }) };
  };
  assert.deepEqual(await charge(12, "fixture-token"), { id: "immediate" });
  assert.equal(attempts, 1, "does not retry a success");
  console.log("Recovery, three-attempt bound and immediate success verified; backoff timing is not certified");
} finally {
  globalThis.fetch = originalFetch;
}
