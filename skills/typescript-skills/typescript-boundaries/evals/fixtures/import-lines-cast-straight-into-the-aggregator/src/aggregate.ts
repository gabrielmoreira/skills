import type { ImportedRecord } from "./import.ts";

const REGION_FALLBACK = "global";

const regionalRules: Record<string, number> = {
  global: 1,
  "eu-west": 2,
  "us-east": 2,
};

export function aggregate(record: ImportedRecord): number {
  const region = record.region ?? REGION_FALLBACK;
  const multiplier = regionalRules[region] ?? 0;
  const quantities = record.items.map((item) => item.quantity);
  if (quantities.some((quantity) => quantity < 0)) {
    throw new Error(`negative quantity in ${record.tenantId}`);
  }
  return quantities.length * multiplier;
}
