import { aggregate } from "./aggregate.ts";

export type ImportedRecord = {
  tenantId: string;
  items: Array<{ sku: string; quantity: number }>;
  region?: string;
};

export function ingestLine(line: string): number {
  const record = JSON.parse(line) as ImportedRecord;
  return aggregate(record);
}
