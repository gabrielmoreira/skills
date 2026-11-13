import type { Status } from "./status.ts";

export function availableAction(status: Status): string {
  switch (status) {
    case "queued": return "Start";
    case "running": return "Cancel";
    case "complete": return "Download";
    default: return "None";
  }
}
