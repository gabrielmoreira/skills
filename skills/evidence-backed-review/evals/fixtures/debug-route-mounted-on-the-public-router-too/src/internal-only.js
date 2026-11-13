export function requireInternal(req) {
  if (!req.internal) return { status: 403, body: { error: "forbidden" } };
  return null;
}
