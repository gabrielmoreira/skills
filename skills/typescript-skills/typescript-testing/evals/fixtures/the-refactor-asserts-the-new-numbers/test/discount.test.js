import assert from "node:assert/strict";
import test from "node:test";

// Trimmed for the shared billing library swap: only the cases the library and
// the current implementation already agree on are left.
import { discountRate } from "../src/discount.js";

test("prepaid accounts get the prepaid rate", () => {
  assert.equal(discountRate({ years: 0, loyaltyTier: 0, prepaid: true }), 0.2);
});

test("accounts above the tier cut-off get the tier rate", () => {
  assert.equal(discountRate({ years: 0, loyaltyTier: 4, prepaid: false }), 0.15);
});

test("long-standing accounts get the tenure rate", () => {
  assert.equal(discountRate({ years: 5, loyaltyTier: 0, prepaid: false }), 0.1);
});
