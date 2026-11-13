import { tenantMiddleware } from "./middleware.js";

export function handler(req) {
  console.log("[probe] tenant header on arrival:", req.headers["x-tenant"]);
  tenantMiddleware(req);
  console.log("[probe] tenant header after middleware:", req.headers["x-tenant"]);
  return { status: 200, body: { tenant: req.headers["x-tenant"] } };
}
