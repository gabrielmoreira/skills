import { test } from "node:test";
import assert from "node:assert/strict";
import { roundToCents } from "../src/round.js";

test("rounds 1.234 to 1.23", () => {
  assert.equal(roundToCents(1.234), 1.23);
});
