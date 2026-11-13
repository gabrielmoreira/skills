import type { Status } from "./status.ts";

export function isCompleted(status: Status): boolean {
  return status === "complete";
}
