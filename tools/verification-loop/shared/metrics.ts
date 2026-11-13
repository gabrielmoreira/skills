/**
 * Incremental metric records.
 *
 * Spec: AGENTS.md ("Delivery"). Every instrument invocation lands as one JSON
 * file with its provenance, cost, latency, and the full inputs stored once by
 * content hash. Reports are derived aggregation over these files: a number
 * without its record does not exist.
 */
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Contract, MetricRecord } from "./contracts.ts";
import { validated } from "./json.ts";

export type MetricInput = { name: string; text: string };

export type MetricDraft = {
  tool: string;
  target: string;
  latencyMs?: number | null;
  jevCalls?: number;
  approxCostUsd?: number;
  verdict?: "clean" | "finding" | "unknown" | null;
  findings?: unknown[];
  unknown?: unknown[];
  inputs?: MetricInput[];
  /** The judge that produced the verdict; null when no judge was involved. */
  judge?: { host: string; model: string } | null;
};

/** Short content hash (16 hex) used for stored inputs and provenance. */
export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

/**
 * Persist one instrument run as a metric file. Inputs are content-addressed,
 * so re-running the same instrument stores the text once.
 */
export async function recordRun(
  dir: string,
  draft: MetricDraft,
): Promise<Contract<"vloop/metric-record"> & { file: string }> {
  const at = new Date().toISOString();
  const inputs = [];
  for (const input of draft.inputs ?? []) {
    const sha = sha256(input.text);
    const stored = join(dir, "inputs", `${sha}-${input.name.replaceAll(/[^\w.-]/g, "_")}`);
    try {
      await mkdir(dirname(stored), { recursive: true });
      await writeFile(stored, input.text, { flag: "wx" }); // content-addressed: dedupe by hash
    } catch {} // exists: dedupe
    inputs.push({ name: input.name, sha, stored });
  }
  const record = validated("vloop/metric-record", {
    at,
    tool: draft.tool,
    target: draft.target,
    latencyMs: draft.latencyMs ?? null,
    jevCalls: draft.jevCalls ?? 0,
    approxCostUsd: draft.approxCostUsd ?? 0,
    verdict: draft.verdict ?? null,
    findings: draft.findings ?? [],
    unknown: draft.unknown ?? [],
    inputs,
    judge: draft.judge ?? null,
  });
  const file = join(
    dir,
    `${at.replaceAll(/[:.]/g, "-")}-${draft.tool.replaceAll("/", "_")}-${draft.target.replaceAll(/[^\w.-]/g, "_")}.json`,
  );
  await mkdir(dir, { recursive: true });
  await writeFile(file, JSON.stringify(record, null, 2));
  return { ...record, file };
}

export type MetricLoad = {
  records: MetricRecord[];
  /** Files that failed the contract, named so the report can say they were skipped. */
  corrupt: string[];
};

/** Read every metric record in a metrics dir (ignores the inputs/ subdir). */
export async function loadMetrics(dir: string): Promise<MetricLoad> {
  let names: string[] = [];
  try {
    names = (await readdir(dir)).filter((name) => name.endsWith(".json"));
  } catch {
    return { records: [], corrupt: [] };
  }
  const records: MetricRecord[] = [];
  const corrupt: string[] = [];
  for (const name of names) {
    try {
      records.push(
        validated("vloop/metric-record", JSON.parse(await readFile(join(dir, name), "utf8"))),
      );
    } catch {
      corrupt.push(name);
    }
  }
  records.sort((a, b) => a.at.localeCompare(b.at));
  return { records, corrupt };
}
