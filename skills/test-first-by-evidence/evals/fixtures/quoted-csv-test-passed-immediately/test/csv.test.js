const assert = require("node:assert/strict");
const test = require("node:test");

const { parseRow } = require("../src/csv.js");

test("keeps a quoted comma inside its field", () => {
  assert.deepEqual(parseRow("Maple,open"), ["Maple", "open"]);
});
