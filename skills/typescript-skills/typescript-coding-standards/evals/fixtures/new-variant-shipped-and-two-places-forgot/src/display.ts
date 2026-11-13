import type { Status } from "./status.ts";

export function statusLabel(status: Status): string {
  switch (status) {
    case "queued": return "Waiting";
    case "running": return "Working";
    case "complete": return "Finished";
    default: return "Unknown";
  }
}
