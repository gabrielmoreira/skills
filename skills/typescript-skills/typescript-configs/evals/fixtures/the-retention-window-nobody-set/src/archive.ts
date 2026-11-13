import { readConfig } from "./config.ts";

export type RecordToArchive = { id: string; createdAtMs: number };

export function selectExpired(records: RecordToArchive[], nowMs: number): RecordToArchive[] {
  const config = readConfig(process.env);
  const cutoffMs = nowMs - config.retentionDays * 24 * 60 * 60 * 1000;
  return records.filter((record) => record.createdAtMs < cutoffMs).slice(0, config.batchSize);
}
