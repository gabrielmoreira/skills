export type ArchiveConfig = {
  retentionDays: number;
  batchSize: number;
  archiveDirectory: string;
};

export function readConfig(env: Record<string, string | undefined>): ArchiveConfig {
  if (env.NODE_ENV === "development") {
    return { retentionDays: 7, batchSize: 10, archiveDirectory: ".archive-local" };
  }
  return {
    retentionDays: Number(env.RETENTION_DAYS ?? "30"),
    batchSize: 100,
    archiveDirectory: "archive",
  };
}
