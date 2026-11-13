const sensitiveFields = new Set(["customerReference", "email", "token"]);

export function redact(event: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(event).map(([key, value]) => [key, sensitiveFields.has(key) ? "[REDACTED]" : value]),
  );
}
