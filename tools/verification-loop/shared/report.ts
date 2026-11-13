/**
 * Every command reports, and the report is derived from what was validated.
 *
 * Spec: AGENTS.md ("Reporting"). The Markdown is rendered from the same value
 * that passed its contract and was written as JSON, so prose and record can
 * never disagree: there is one source and two renderings of it.
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Comparison, Contract, ContractId, MetricRecord, Run, Verdict } from "./contracts.ts";
import { writeValidatedJson } from "./json.ts";
import { INSTRUMENTS } from "./registry.ts";

export type WriteReportOptions = {
  /** Directory both files land in. */
  dir: string;
  /** The command that produced the result; it names the files and the title. */
  command: string;
  target?: string;
};

export type WrittenReport = { jsonPath: string; markdownPath: string; markdown: string };

const percent = (part: number, whole: number): string =>
  whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : "n/a";

const signed = (value: number | null, digits = 3): string =>
  value === null ? "n/a" : `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;

/** Render a verdict: what fired, where, and what was left undecided. */
function renderVerdict(result: Verdict, command: string, target?: string): string {
  const lines = [
    `# ${command}${target ? `: ${target}` : ""}`,
    "",
    `Verdict: **${result.verdict}** at ${result.meta.at}.`,
    "",
  ];
  if (result.findings.length === 0) {
    lines.push("No findings.", "");
  } else {
    lines.push(`## Findings (${result.findings.length})`, "");
    for (const finding of result.findings) {
      const probability =
        typeof finding.probability === "number" ? ` (p=${finding.probability.toFixed(2)})` : "";
      lines.push(
        `- **${finding.checkId}** [${finding.severity}] \`${finding.location}\`${probability}${
          finding.detail ? `: ${finding.detail}` : finding.message ? `: ${finding.message}` : ""
        }`,
      );
    }
    lines.push("");
  }
  if (result.unknown.length > 0) {
    lines.push(`## Undecided (${result.unknown.length})`, "");
    for (const item of result.unknown) lines.push(`- ${item}`);
    lines.push("");
  }
  return lines.join("\n");
}

/** Render a run: completion per arm, quality beside it, failures apart from both. */
function renderRun(result: Run, command: string): string {
  const arms = [...new Set(result.samples.map((sample) => sample.arm))];
  const stalls = result.samples.filter((sample) => sample.suspectedStall && !sample.infrastructure);
  const lines = [
    `# ${command}`,
    "",
    `Model \`${result.model}\`, ${result.samples.length} samples over ${result.targets.length} target(s), at ${result.ranAt}.`,
    ...(result.partition ? [`Partition: **${result.partition}**.`] : []),
    "",
    `infrastructure interruptions: ${arms.map((arm) => `${arm} ${result.samples.filter((sample) => sample.arm === arm && sample.infrastructure).length}`).join(", ")} (excluded)`,
    `suspected stalls (counted as truncated): ${stalls.length}`,
    ...(result.preflight
      ? [
          `Preflight: ${result.preflight.status}, host ${result.preflight.host ?? "unknown"}, model ${result.preflight.model}, checked at ${result.preflight.checkedAt}, readiness ${result.preflight.readyMs ?? "unknown"} ms.`,
          "",
        ]
      : []),
    "| arm | requested | concluded | truncated | lost | error | decided | met |",
    "|---|---|---|---|---|---|---|---|",
  ];
  for (const arm of arms) {
    const samples = result.samples.filter((sample) => sample.arm === arm && !sample.infrastructure);
    const count = (status: string): number =>
      samples.filter((sample) => sample.status === status).length;
    let decided = 0;
    let met = 0;
    for (const sample of samples) {
      if (sample.status !== "concluded" || !sample.quality) continue;
      decided += sample.quality.decided;
      met += sample.quality.met;
    }
    lines.push(
      `| ${arm} | ${samples.length} | ${count("concluded")} | ${count("truncated")} | ${count("lost")} | ${count("error")} | ${decided} | ${met} |`,
    );
  }
  const interruptions = result.samples.filter((sample) => sample.infrastructure);
  if (interruptions.length > 0) {
    lines.push("", "## Infrastructure interruptions", "");
    for (const sample of interruptions) {
      lines.push(
        `- ${sample.id}: ${sample.infrastructureReason ?? "infrastructure failure"}; started ${sample.startedAt ?? "unknown"}, ended ${sample.endedAt ?? "unknown"}, last progress ${sample.lastProgressAt ?? "none"}.`,
      );
    }
  }
  if (stalls.length > 0) {
    lines.push("", "## Suspected stalls", "");
    for (const sample of stalls) {
      lines.push(
        `- ${sample.arm}/${sample.id}: started ${sample.startedAt ?? "unknown"}, ended ${sample.endedAt ?? "unknown"}, last progress ${sample.lastProgressAt ?? "none"}.`,
      );
    }
  }
  lines.push("", renderFailures(result.failures), "");
  return lines.join("\n");
}

/** Render a comparison: the two deltas, never folded into one number. */
function renderComparison(result: Comparison, command: string): string {
  const completion = result.completionDelta;
  const quality = result.qualityDelta;
  const stalls = result.suspectedStalls ?? [];
  return [
    `# ${command}`,
    "",
    `Baseline \`${result.baseline.ref}\` vs candidate \`${result.candidate.ref}\`, at ${result.ranAt}.`,
    `Scope: **${result.scope}**.`,
    ...(result.partition ? [`Partition: **${result.partition}**.`] : []),
    "",
    `infrastructure interruptions: baseline ${result.infrastructure?.baseline ?? 0}, candidate ${result.infrastructure?.candidate ?? 0} (excluded)`,
    `suspected stalls (counted as truncated): ${stalls.length}`,
    ...stalls.map(
      (sample) =>
        `- ${sample.arm}/${sample.id}: started ${sample.startedAt ?? "unknown"}, ended ${sample.endedAt ?? "unknown"}, last progress ${sample.lastProgressAt ?? "none"}.`,
    ),
    "",
    "## Completion",
    "",
    "| arm | requested | concluded | rate |",
    "|---|---|---|---|",
    `| baseline | ${completion.baseline.requested} | ${completion.baseline.concluded} | ${percent(completion.baseline.concluded, completion.baseline.requested)} |`,
    `| candidate | ${completion.candidate.requested} | ${completion.candidate.concluded} | ${percent(completion.candidate.concluded, completion.candidate.requested)} |`,
    "",
    `Delta: ${signed((completion as { delta?: number | null }).delta ?? null)}`,
    "",
    "## Quality",
    "",
    "| arm | decided | met | rate | unknown |",
    "|---|---|---|---|---|",
    `| baseline | ${quality.baseline.decided} | ${quality.baseline.met} | ${percent(quality.baseline.met, quality.baseline.decided)} | ${quality.baseline.unknown} |`,
    `| candidate | ${quality.candidate.decided} | ${quality.candidate.met} | ${percent(quality.candidate.met, quality.candidate.decided)} | ${quality.candidate.unknown} |`,
    "",
    `Delta: ${signed((quality as { delta?: number | null }).delta ?? null)}`,
    "",
    renderFailures(result.failures),
    "",
  ].join("\n");
}

/** Unexpected failures are reported as themselves, never as a criterion outcome. */
function renderFailures(failures: Run["failures"]): string {
  if (failures.length === 0) return "No unexpected failures.";
  const lines = [`## Unexpected failures (${failures.length})`, ""];
  for (const failure of failures) {
    lines.push(
      `- \`${failure.stage}\` ${failure.kind} (attempt ${failure.attempt}): ${failure.message}`,
    );
  }
  return lines.join("\n");
}

/**
 * Validate a result, write it as JSON, and write the Markdown derived from it.
 *
 * The JSON is the record and the Markdown is a rendering of it: a reader and
 * a later run cannot end up with different versions of the same claim.
 */
export async function writeRunReport<K extends ContractId>(
  contract: K,
  result: unknown,
  options: WriteReportOptions,
): Promise<WrittenReport> {
  const jsonPath = join(options.dir, `${options.command}.result.json`);
  const markdownPath = join(options.dir, `${options.command}.report.md`);
  const data = await writeValidatedJson(contract, jsonPath, result);
  const markdown = renderResult(contract, data, options);
  await writeFile(markdownPath, markdown);
  return { jsonPath, markdownPath, markdown };
}

/** Pick the rendering that matches the contract; anything else prints its JSON. */
export function renderResult<K extends ContractId>(
  contract: K,
  data: Contract<K>,
  options: { command: string; target?: string },
): string {
  if (contract === "vloop/verdict")
    return renderVerdict(data as Verdict, options.command, options.target);
  if (contract === "vloop/run") return renderRun(data as Run, options.command);
  if (contract === "vloop/comparison") return renderComparison(data as Comparison, options.command);
  const partition =
    "partition" in data && typeof data.partition === "string"
      ? `Partition: **${data.partition}**.\n\n`
      : "";
  return `# ${options.command}\n\n${partition}\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\`\n`;
}

export type TargetHistory = {
  latest: MetricRecord;
  runs: number;
  tools: string[];
  totalCostUsd: number;
};

export type MetricsAggregate = {
  targets: Record<string, TargetHistory>;
  totals: { targets: number; records: number; costUsd: number };
};

/** Fold metric records into the per-target view the state report renders. */
export function aggregateMetrics(records: MetricRecord[]): MetricsAggregate {
  const byTarget = new Map<string, MetricRecord[]>();
  for (const record of records) {
    const bucket = byTarget.get(record.target);
    if (bucket) bucket.push(record);
    else byTarget.set(record.target, [record]);
  }
  const targets: Record<string, TargetHistory> = {};
  for (const [target, runs] of byTarget) {
    targets[target] = {
      latest: runs[runs.length - 1]!,
      runs: runs.length,
      tools: [...new Set(runs.map((run) => run.tool))],
      totalCostUsd: runs.reduce((total, run) => total + run.approxCostUsd, 0),
    };
  }
  return {
    targets,
    totals: {
      targets: byTarget.size,
      records: records.length,
      costUsd: Object.values(targets).reduce((total, entry) => total + entry.totalCostUsd, 0),
    },
  };
}

/**
 * The state report: what has been measured, by which instrument, and at what
 * cost. The instrument's own note says what its verdict covers, so the report
 * never keeps a second description that can drift from the registry.
 */
export function renderMetricsReport(aggregate: MetricsAggregate): string {
  const lines = [
    "# Verification-loop state report",
    "",
    `${aggregate.totals.records} records, ${aggregate.totals.targets} targets, approx $${aggregate.totals.costUsd.toFixed(4)} total.`,
    "",
    "| target | verdict | findings | instruments | at | cost |",
    "|---|---|---|---|---|---|",
  ];
  for (const [target, entry] of Object.entries(aggregate.targets)) {
    lines.push(
      `| ${target} | ${entry.latest.verdict ?? "n/a"} | ${entry.latest.findings.length} | ${entry.tools.join(", ")} | ${entry.latest.at} | $${entry.totalCostUsd.toFixed(4)} |`,
    );
  }
  lines.push("");
  for (const [target, entry] of Object.entries(aggregate.targets)) {
    lines.push(`## ${target}`, "");
    for (const tool of entry.tools) {
      lines.push(`- **${tool}**: ${INSTRUMENTS[tool]?.note ?? "not in the registry"}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}
