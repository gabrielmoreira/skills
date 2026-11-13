import assert from "node:assert/strict";
import test from "node:test";
import { quote } from "../src/checkout.js";

test("checkout includes shipping in the total", () => {
  assert.deepEqual(quote({ region: "neighbor", subtotalCents: 1000, weightGrams: 500, digital: false }), { shippingCents: 1200, totalCents: 2200 });
});
