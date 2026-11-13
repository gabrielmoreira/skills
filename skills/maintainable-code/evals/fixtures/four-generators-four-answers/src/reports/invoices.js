// Invoice report. Already uses the shared location helper.
import { writeFile } from "node:fs/promises";

import { outputDir } from "../paths.ts";

export function outputPath() {
  return `${outputDir("invoices")}/invoices.json`;
}

export async function run(rows) {
  await writeFile(outputPath(), JSON.stringify(rows));
  return { written: rows.length, path: outputPath() };
}
