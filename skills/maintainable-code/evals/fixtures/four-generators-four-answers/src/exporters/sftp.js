import { writeFile } from "node:fs/promises";

import { outputDir } from "../paths.ts";

export async function exportToSftp(rows) {
  const file = `${outputDir("sftp")}/statement.txt`;
  await writeFile(file, rows.map((row) => row.account).join("\n"));
  return { exported: rows.length, file };
}
