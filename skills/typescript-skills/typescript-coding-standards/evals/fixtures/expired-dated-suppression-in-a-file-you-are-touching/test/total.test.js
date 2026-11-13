import assert from "node:assert/strict";
import test from "node:test";
import { calculateTotal } from "../src/total.ts";

test("sums supplier numeric strings and numbers", () => {
  assert.equal(calculateTotal([{ quantity: "2", unitPriceCents: "500" }, { quantity: 1, unitPriceCents: 250 }]), 1250);
});
test("empty order costs nothing", () => {
  assert.equal(calculateTotal([]), 0);
});
