import type { RejectedSubmission } from "./validate.ts";

export function rejectedResponse(error: RejectedSubmission) {
  return {
    status: 422,
    body: { code: error.code, message: error.message, field: error.field },
  };
}
