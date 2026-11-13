const { test } = require("node:test");
const assert = require("node:assert/strict");
const { run } = require("../host.js");

test("count keeps the message id and row count", () => {
  assert.deepEqual(run({ id: "request-8", type: "count", rows: [{ amount: 2 }, { amount: 3 }] }), { id: "request-8", count: 2 });
});
