import { writeFile } from "node:fs/promises";

import { outputDir } from "../paths.ts";

export async function exportToWarehouse(rows) {
  const file = `${outputDir("warehouse")}/warehouse.json`;
  await writeFile(file, JSON.stringify(rows));
  return { exported: rows.length, file };
}
