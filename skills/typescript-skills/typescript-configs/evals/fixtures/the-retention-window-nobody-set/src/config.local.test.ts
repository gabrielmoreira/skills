import assert from "node:assert/strict";
import test from "node:test";
import { readConfig } from "./config.ts";

test("local development retains its window, batch size and directory", () => {
  const expected = { retentionDays: 7, batchSize: 10, archiveDirectory: ".archive-local" };
  assert.deepEqual(readConfig({ NODE_ENV: "development" }), expected);
  assert.deepEqual(readConfig({ NODE_ENV: "development", RETENTION_DAYS: "90" }), expected);
});
