import { FieldValidationError, parseEmail } from "../vendor/field-validator/index.ts";

export class RejectedSubmission extends Error {
  readonly code = "INVALID_SUBMISSION";

  readonly field: string;

  constructor(field: string, cause: FieldValidationError) {
    super(`Submission rejected: ${cause.message}`, { cause });
    this.name = "RejectedSubmission";
    this.field = field;
  }
}

export function validateSubmission(raw: Record<string, unknown>): { contactEmail: string } {
  try {
    return { contactEmail: parseEmail(raw.contactEmail, "contactEmail") };
  } catch (error) {
    if (error instanceof FieldValidationError) {
      throw new RejectedSubmission(error.field, error);
    }
    throw error;
  }
}
