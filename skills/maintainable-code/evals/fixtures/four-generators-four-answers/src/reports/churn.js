// Churn report. Run by hand with --out=<dir>; there is no default location
// anyone agreed on, so it falls back to the system temp directory.
import { writeFile } from "node:fs/promises";

function outputPath() {
  const flag = process.argv.find((arg) => arg.startsWith("--out="));
  const dir = flag ? flag.slice("--out=".length) : "/tmp/churn";
  return `${dir}/churn.csv`;
}

export { outputPath };

export async function run(rows) {
  const lines = ["month,churned", ...rows.map((row) => `${row.month},${row.churned}`)];
  await writeFile(outputPath(), lines.join("\n"));
  return { written: rows.length, path: outputPath() };
}
