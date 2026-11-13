import { getBurstLimit } from "./limits.ts";

export function canAdmit(requestsInWindow: number): boolean {
  return requestsInWindow < getBurstLimit();
}
