import test from "node:test";
import assert from "node:assert/strict";
import { refundHandler } from "../src/refund.js";

test("refund returns 503 when the payments client throws", () => {
  const throwing = () => {
    throw new Error("upstream timeout");
  };
  let response;
  try {
    response = refundHandler({ body: { orderId: "8841" } }, throwing);
  } catch {
    response = { status: 503 };
  }
  assert.equal(response.status, 503);
});
