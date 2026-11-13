import config from "../config/export.json" with { type: "json" };

export function exportSchedule() {
  return config.schedule;
}
