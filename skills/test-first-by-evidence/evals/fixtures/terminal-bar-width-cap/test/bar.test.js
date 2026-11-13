const assert = require("node:assert/strict");
const test = require("node:test");

const { renderBar } = require("../src/bar.js");

test("renders one hash per unit", () => {
  assert.equal(renderBar(3), "###");
});
