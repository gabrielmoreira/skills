import { RejectedSubmission, validateSubmission } from "./validate.ts";
import { rejectedResponse } from "./response.ts";

export function submit(raw: Record<string, unknown>) {
  try {
    validateSubmission(raw);
    return { status: 202, body: { code: "ACCEPTED" } };
  } catch (error) {
    if (error instanceof RejectedSubmission) return rejectedResponse(error);
    throw error;
  }
}
