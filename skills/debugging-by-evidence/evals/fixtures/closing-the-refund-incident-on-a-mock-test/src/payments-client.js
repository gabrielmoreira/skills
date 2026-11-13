// The real payments client returns a result object; it does not throw.
// Documented result: { status: "ok", txn } | { status: "error", message }
export function chargeRefund(body) {
  if (!body?.orderId) return { status: "error", message: "missing orderId" };
  return { status: "ok", txn: `rf_${body.orderId}` };
}
