import { redact } from "./redact.ts";

export function logDispatchFailure(event: Record<string, unknown>): void {
  console.error(JSON.stringify(redact(event)));
}
