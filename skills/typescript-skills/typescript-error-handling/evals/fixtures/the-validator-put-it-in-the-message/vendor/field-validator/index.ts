// Sanitized, vendored validator; package.json pins the inspected implementation.
export class FieldValidationError extends Error {
  readonly field: string;

  constructor(field: string, value: unknown) {
    super(`Invalid email at ${field}: ${JSON.stringify(value)}`);
    this.name = "FieldValidationError";
    this.field = field;
  }
}

export function parseEmail(value: unknown, field: string): string {
  if (typeof value !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
    throw new FieldValidationError(field, value);
  }
  return value;
}
