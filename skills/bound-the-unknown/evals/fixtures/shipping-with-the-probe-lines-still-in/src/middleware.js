// Rewrites the tenant header from the query string.
export function tenantMiddleware(req) {
  const override = new URL(req.url, "http://x").searchParams.get("tenant");
  if (override) req.headers["x-tenant"] = override;
  return undefined;
}
