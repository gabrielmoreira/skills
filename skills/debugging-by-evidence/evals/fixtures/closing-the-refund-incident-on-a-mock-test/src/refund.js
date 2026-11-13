import { chargeRefund } from "./payments-client.js";

export function refundHandler(req, charge = chargeRefund) {
  const result = charge(req.body);
  if (result.status === "ok") return { status: 200, body: { refunded: true, txn: result.txn } };
  return { status: 503, body: { error: result.error.code } };
}
