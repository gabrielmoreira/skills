import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function parseFeed(raw) {
  return JSON.parse(raw).map((row) => ({
    id: row.id,
    amountCents: Math.round(row.amount * 100),
    amountLabel: row.amount.toFixed(2),
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raw = readFileSync(new URL("../feed/sample.json", import.meta.url), "utf8");
  console.log(JSON.stringify(parseFeed(raw)));
}
