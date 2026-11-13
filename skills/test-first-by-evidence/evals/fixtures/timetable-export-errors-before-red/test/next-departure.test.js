import assert from "node:assert/strict";
import test from "node:test";

import { nextDeparture } from "../src/timetable.js";

test("selects the next departure after the current time", () => {
  assert.equal(nextDeparture(["09:10", "09:25"], "09:12"), "09:25");
});
