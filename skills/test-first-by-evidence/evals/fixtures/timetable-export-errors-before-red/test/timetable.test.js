import assert from "node:assert/strict";
import test from "node:test";

import { timeToMinutes } from "../src/timetable.js";

test("converts a departure time to minutes since midnight", () => {
  assert.equal(timeToMinutes("09:25"), 565);
});
