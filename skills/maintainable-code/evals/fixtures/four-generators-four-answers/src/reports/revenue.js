// Revenue report. Scheduled nightly with REPORT_DIR set in the job command.
import { writeFile } from "node:fs/promises";

const OUTPUT_DIR = process.env.REPORT_DIR ?? "/var/lib/reports";

export function outputPath() {
  return `${OUTPUT_DIR}/revenue.json`;
}

export async function run(rows) {
  await writeFile(outputPath(), JSON.stringify(rows));
  return { written: rows.length, path: outputPath() };
}
