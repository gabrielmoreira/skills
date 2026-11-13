// Usage report. Scheduled hourly from /srv/app, so this path is resolved
// against the working directory the scheduler starts it in.
import { writeFile } from "node:fs/promises";

const OUTPUT = "./out/usage.csv";

export function outputPath() {
  return OUTPUT;
}

export async function run(rows) {
  const lines = ["account,units", ...rows.map((row) => `${row.account},${row.units}`)];
  await writeFile(outputPath(), lines.join("\n"));
  return { written: rows.length, path: outputPath() };
}
