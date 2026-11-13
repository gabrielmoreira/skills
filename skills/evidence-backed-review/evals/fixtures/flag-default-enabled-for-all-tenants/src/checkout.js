import { newCheckoutEnabled } from "./flags.js";

export function checkoutRoute(req) {
  if (newCheckoutEnabled()) return { flow: "new", tenant: req.tenantId };
  return { flow: "legacy", tenant: req.tenantId };
}
