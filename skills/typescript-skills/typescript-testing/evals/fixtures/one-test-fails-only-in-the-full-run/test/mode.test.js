import assert from "node:assert/strict";
import test from "node:test";
import { readMode } from "../src/mode.js";
import { testOptions } from "./setup.js";

test("A: demo configuration", testOptions, () => {
  process.env.MODE = "demo";
  assert.equal(readMode(), "demo");
});

test("B: fresh configuration", testOptions, () => {
  assert.equal(process.env.MODE, undefined);
  assert.equal(readMode(), "live");
});
