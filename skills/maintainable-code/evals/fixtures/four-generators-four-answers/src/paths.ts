// Shared filesystem locations for the reporting service.
//
// The exporters and the invoice generator already route through here. The other
// report generators predate it and resolve their own paths.

export type ExportTarget = "warehouse" | "sftp" | "invoices";

export function outputDir(target: ExportTarget = "invoices"): string {
  const override = process.env.REPORT_OUT_DIR;
  if (override) return override;
  if (target === "sftp") return "./out/sftp";
  return "./out";
}
