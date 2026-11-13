#!/usr/bin/env node
/**
 * Maintenance CLI for the verification-loop tooling.
 *
 * This is a run-only, no-export CLI that maintains the shared/ contracts
 * and the verification-loop tooling. It is imported by nothing.
 *
 * Commands:
 *   contracts [id]       list all live contract IDs or print one schema
 *   validate <file>      validate a JSON artifact against its declared contract
 *   env                  report environment dependency health
 *   instruments          list registry instruments with status
 *   drift [dir]          scan JSON artifacts for contract mismatches
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Shared exports are imported via the shared/index.ts surface.
// The run-only entrypoint is imported by nothing.
import {
  CONTRACTS,
  CONTRACT_IDS,
  INSTRUMENTS,
  parseContract,
  resolveOmpModel,
  DEFAULT_MODEL,
  jev,
  judgeIdentity,
  type ContractId,
} from "./shared/index.ts";

const USAGE = `Usage: devkit <command> [arguments] [options]

Commands:
  contracts [id]       list all live contract IDs or print one schema
  validate <file>      validate a JSON artifact against its declared contract
  env                  report environment dependency health
  instruments          list registry instruments with status
  drift [dir]          scan JSON artifacts for contract mismatches

Options:
  --id <contract>      select a contract ID to print its schema
  --as <contract>      override the declared contract for validation
  --id <id>            select a contract ID for validation
  --as <contract>      override the declared contract for validation
  --file <file>        path to the artifact to validate
  --dir <dir>          directory to scan for drift (default: .local/verification-loop/runs)
  --help               show this help

Exit codes:
  0 — success
  1 — findings or issues detected
  2 — usage error
`;

type Parsed =
  | { ok: true; command: "contracts"; id: string | null }
  | { ok: true; command: "validate"; file: string; contract: string | null }
  | { ok: true; command: "env" }
  | { ok: true; command: "instruments" }
  | { ok: true; command: "drift"; dir: string }
  | { ok: true; command: "help" }
  | { ok: false; message: string };

type ContractDeclaration = { id: ContractId | null; reason?: string };

type JsonSchemaCapable = { toJSONSchema?: () => unknown };

type Check = { name: string; status: "present" | "missing"; detail: string };

const isContractId = (value: string): value is ContractId =>
  (CONTRACT_IDS as readonly string[]).includes(value);

function optionValue(
  argv: string[],
  index: number,
  option: string,
): { value?: string; next: number; error?: string } {
  const token = argv[index]!;
  const equals = token.indexOf("=");
  if (equals >= 0) {
    const value = token.slice(equals + 1);
    return value
      ? { value, next: index + 1 }
      : { next: index + 1, error: `${option} needs a value` };
  }
  const value = argv[index + 1];
  if (!value || value.startsWith("--"))
    return { next: index + 1, error: `${option} needs a value` };
  return { value, next: index + 2 };
}

function parseArgs(argv: string[]): Parsed {
  if (argv.length === 0 || argv[0] === "-h" || argv[0] === "--help")
    return { ok: true, command: "help" };
  const command = argv[0];
  if (
    command !== "contracts" &&
    command !== "validate" &&
    command !== "env" &&
    command !== "instruments" &&
    command !== "drift"
  ) {
    return { ok: false, message: `unknown command: ${command}` };
  }
  const positionals: string[] = [];
  let id: string | null = null;
  let contract: string | null = null;
  for (let index = 1; index < argv.length;) {
    const token = argv[index]!;
    if (token === "-h" || token === "--help") return { ok: true, command: "help" };
    if (token === "--id" || token.startsWith("--id=")) {
      const result = optionValue(argv, index, "--id");
      if (result.error) return { ok: false, message: result.error };
      id = result.value!;
      index = result.next;
      continue;
    }
    if (token === "--as" || token.startsWith("--as=")) {
      const result = optionValue(argv, index, "--as");
      if (result.error) return { ok: false, message: result.error };
      contract = result.value!;
      index = result.next;
      continue;
    }
    if (token.startsWith("--")) return { ok: false, message: `unknown option: ${token}` };
    positionals.push(token);
    index++;
  }
  if (command === "contracts") {
    if (positionals.length > 0)
      return { ok: false, message: "contracts does not take a positional argument" };
    if (contract !== null) return { ok: false, message: "contracts does not accept --as" };
    return { ok: true, command, id };
  }
  if (command === "validate") {
    if (positionals.length !== 1) return { ok: false, message: "validate needs exactly one file" };
    if (id !== null) return { ok: false, message: "validate does not accept --id" };
    return { ok: true, command, file: positionals[0]!, contract };
  }
  if (id !== null || contract !== null || positionals.length > (command === "drift" ? 1 : 0)) {
    return { ok: false, message: `${command} received an unsupported argument` };
  }
  if (command === "drift")
    return {
      ok: true,
      command,
      dir: positionals[0] ?? join(".local", "verification-loop", "runs"),
    };
  if (positionals.length > 0)
    return { ok: false, message: `${command} does not take a positional argument` };
  return { ok: true, command };
}

function schemaFor(id: ContractId): unknown {
  const schema = CONTRACTS[id] as unknown as JsonSchemaCapable;
  if (typeof schema.toJSONSchema !== "function")
    throw new Error(`contract ${id} cannot produce JSON Schema`);
  return schema.toJSONSchema();
}

function commandContracts(id: string | null): { code: number; output: string } {
  if (id === null) {
    return {
      code: 0,
      output: ["devkit contracts:", ...CONTRACT_IDS.map((value) => `  ${value}`)].join("\n"),
    };
  }
  if (!isContractId(id)) return { code: 2, output: `UNKNOWN_CONTRACT: ${id}` };
  return { code: 0, output: `${id}\n${JSON.stringify(schemaFor(id), null, 2)}` };
}

function declaredContract(value: unknown, file: string): ContractDeclaration {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    for (const key of ["$contract", "contractId", "contract"]) {
      if (typeof record[key] !== "string") continue;
      const declared = record[key] as string;
      if (isContractId(declared)) return { id: declared };
      if (declared.startsWith("vloop/"))
        return { id: null, reason: `unknown contract ${declared}` };
    }
  }
  const fileName = basename(file).toLowerCase();
  const fileStem = fileName
    .replace(/\.json$/, "")
    .replaceAll("-", "/")
    .replaceAll("_", "/");
  const direct = CONTRACT_IDS.find((id) => id.toLowerCase() === fileStem);
  if (direct) return { id: direct };

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const has = (...keys: string[]): boolean => keys.every((key) => key in record);
    if (has("command", "generatedAt", "resultRef", "summary", "failures"))
      return { id: "vloop/report" };
    if (has("ranAt", "command", "model", "targets", "samples", "failures"))
      return { id: "vloop/run" };
    if (
      has("ranAt", "model", "baseline", "candidate", "runRefs", "completionDelta", "qualityDelta")
    )
      return { id: "vloop/comparison" };
    if (has("ranAt", "target", "budget", "candidates", "retained", "failures"))
      return { id: "vloop/optimization" };
    if (has("at", "tool", "target", "jevCalls", "approxCostUsd", "inputs"))
      return { id: "vloop/metric-record" };
    if (has("verdict", "findings", "evidence", "unknown", "meta")) return { id: "vloop/verdict" };
    if (has("id", "target", "task", "criteria", "partition")) return { id: "vloop/scenario" };
    if (has("skill", "groups", "scenarios", "defaults")) return { id: "vloop/eval-manifest" };
    if (has("id", "workspace", "verifier")) return { id: "vloop/fixture" };
    if (has("entries")) return { id: "vloop/router-index" };
    if (has("stage", "kind", "retryable", "attempt", "message")) return { id: "vloop/failure" };
    if (has("attempt", "stage", "status", "startedAt", "durationMs"))
      return { id: "vloop/attempt" };
  }

  if (fileName.endsWith(".result.json") || fileName === "result.json")
    return { id: "vloop/report" };
  return { id: null, reason: "unknown contract" };
}

async function readJson(file: string): Promise<{ value?: unknown; error?: string }> {
  let text: string;
  try {
    text = await readFileSync(file, "utf8");
  } catch (cause) {
    return { error: `cannot read ${file}: ${(cause as Error).message}` };
  }
  try {
    return { value: JSON.parse(text) };
  } catch {
    return { error: `$: invalid JSON in ${file}` };
  }
}

function issueLines(
  file: string,
  id: ContractId,
  issues: Array<{ path: string; message: string }>,
): string[] {
  return issues.map((issue) => `CONTRACT_INVALID ${file} ${id} ${issue.path}: ${issue.message}`);
}

async function commandValidate(
  file: string,
  explicit: string | null,
): Promise<{ code: number; output: string }> {
  const parsed = await readJson(file);
  if (parsed.error) return { code: 1, output: `CONTRACT_INVALID ${file} unknown: ${parsed.error}` };

  const id = explicit ?? declaredContract(parsed.value, file).id;
  if (explicit !== null && !isContractId(explicit)) {
    return {
      code: 1,
      output: `CONTRACT_INVALID ${file} --as: ${explicit} is not a known contract`,
    };
  }
  if (!id) return { code: 1, output: `CONTRACT_INVALID ${file} unknown contract` };
  const result = parseContract(id as ContractId, parsed.value);
  if (!result.ok) {
    return { code: 1, output: issueLines(file, id as ContractId, result.errors).join("\n") };
  }
  return { code: 0, output: `OK: ${file} is valid against ${id}` };
}

function configuredEndpoint(): { endpoint: string | null; source: string | null } {
  for (const name of [
    "LOCAL_LLM_HEALTH_URL",
    "LOCAL_LLM_ENDPOINT",
    "LOCAL_LLM_URL",
    "LOCAL_LLM_BASE_URL",
  ]) {
    const value = process.env[name]?.trim();
    if (value) return { endpoint: value, source: `env:${name}` };
  }
  const configuredPath = process.env.LOCAL_LLM_CONFIG?.trim();
  const paths = [configuredPath, join(homedir(), ".local-llm", "config.toml")].filter(
    (value, index, all): value is string => Boolean(value) && all.indexOf(value) === index,
  );
  for (const path of paths) {
    try {
      const text = readFileSync(path, "utf8");
      const match = text.match(
        /^\s*(?:health_url|healthUrl|endpoint|url|base_url|baseUrl)\s*=\s*["']([^"']+)["']/m,
      );
      if (match?.[1]) return { endpoint: match[1], source: `config:${path}` };
    } catch {
      // A missing optional config is reported as a missing local service below.
    }
  }
  return { endpoint: null, source: null };
}

async function checkLocalLlm(): Promise<Check> {
  const configuration = configuredEndpoint();
  if (!configuration.endpoint)
    return { name: "Local LLM", status: "missing", detail: "no endpoint configured" };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch(configuration.endpoint, { signal: controller.signal });
    return {
      name: "Local LLM",
      status: response.ok ? "present" : "missing",
      detail: `${configuration.source}; HTTP ${response.status}`,
    };
  } catch (cause) {
    return {
      name: "Local LLM",
      status: "missing",
      detail: `${configuration.source}; ${(cause as Error).message}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One minimal judge call. A refused account (402/403) or a dead host fails before
 * inference, so only a working judge spends anything, and that is one tiny call.
 */
async function checkJudge(): Promise<Check> {
  const { host, model } = judgeIdentity();
  const name = `Judge (${host}, ${model})`;
  // 30 s covers a cold local model load (~15 s) yet bounds a host that never answers.
  const fetchBounded: typeof fetch = (input, init) =>
    fetch(input, { ...init, signal: AbortSignal.timeout(30_000) });
  try {
    await jev(
      "probe",
      { alive: { type: "noul", instructions: "The state is empty" } },
      { fetch: fetchBounded },
    );
    return { name, status: "present", detail: "answered" };
  } catch (cause) {
    const error = cause as Error & { code?: string };
    return { name, status: "missing", detail: error.code ?? "JEV_ERROR" };
  }
}

async function commandEnv(): Promise<{ code: number; output: string }> {
  const checks: Check[] = [];
  const jevPresent = Boolean(
    process.env.TYPESAFE_AI_API_KEY?.trim() || process.env.TYPESAFE_API_KEY?.trim(),
  );
  checks.push({
    name: "Jev key",
    status: jevPresent ? "present" : "missing",
    detail: jevPresent ? "key is set" : "TYPESAFE_AI_API_KEY or TYPESAFE_API_KEY is not set",
  });
  try {
    const model = await resolveOmpModel(DEFAULT_MODEL);
    checks.push({ name: `OMP model (${DEFAULT_MODEL})`, status: "present", detail: model });
  } catch (cause) {
    checks.push({
      name: `OMP model (${DEFAULT_MODEL})`,
      status: "missing",
      detail: (cause as Error).message,
    });
  }
  checks.push(await checkLocalLlm());
  checks.push(await checkJudge());
  try {
    const version = execFileSync("git", ["--version"], { encoding: "utf8", stdio: "pipe" }).trim();
    checks.push({ name: "git", status: "present", detail: version || "available" });
  } catch (cause) {
    checks.push({ name: "git", status: "missing", detail: (cause as Error).message });
  }
  const missing = checks.filter((check) => check.status === "missing").length;
  const lines = [
    "devkit env:",
    ...checks.map((check) => `  [${check.status}] ${check.name}: ${check.detail}`),
    `${missing} missing dependency(s)`,
  ];
  return { code: missing > 0 ? 1 : 0, output: lines.join("\n") };
}

function commandInstruments(): { code: number; output: string } {
  const lines = ["devkit instruments:"];
  for (const [tool, entry] of Object.entries(INSTRUMENTS)) {
    lines.push(`  ${tool}: ${entry.status}`);
    if (entry.note) lines.push(`    note: ${entry.note}`);
  }
  return { code: 0, output: lines.join("\n") };
}

async function walkJson(dir: string): Promise<string[]> {
  const files: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walkJson(path)));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".json")) files.push(path);
  }
  return files;
}

async function commandDrift(dir: string): Promise<{ code: number; output: string }> {
  let files: string[];
  try {
    files = await walkJson(dir);
  } catch (cause) {
    return { code: 2, output: `DRIFT_READ_FAILED: ${(cause as Error).message}` };
  }
  const findings: string[] = [];
  for (const file of files) {
    const parsed = await readJson(file);
    if (parsed.error) {
      findings.push(`${file}: unknown contract (${parsed.error})`);
      continue;
    }
    const declaration = declaredContract(parsed.value, file);
    if (!declaration.id) {
      findings.push(`${file}: ${declaration.reason ?? "unknown contract"}`);
      continue;
    }
    const result = parseContract(declaration.id, parsed.value);
    if (!result.ok) findings.push(...issueLines(file, declaration.id, result.errors));
  }
  const lines = [
    `devkit drift: ${files.length} JSON artifact(s), ${findings.length} issue(s)`,
    ...findings,
  ];
  return { code: findings.length > 0 ? 1 : 0, output: lines.join("\n") };
}

async function runCli(argv: string[]): Promise<{ code: number; output: string }> {
  const parsed = parseArgs(argv);
  if (!parsed.ok) return { code: 2, output: `${USAGE}\n${parsed.message}` };
  if (parsed.command === "help") return { code: 0, output: USAGE.trimEnd() };
  if (parsed.command === "contracts") return commandContracts(parsed.id);
  if (parsed.command === "validate") return commandValidate(parsed.file, parsed.contract);
  if (parsed.command === "env") return commandEnv();
  if (parsed.command === "instruments") return commandInstruments();
  return commandDrift(parsed.dir);
}

const invokedDirectly = Boolean(process.argv[1]) && basename(process.argv[1]!) === "devkit.ts";
if (invokedDirectly) {
  runCli(process.argv.slice(2))
    .then((result) => {
      if (result.output) console.log(result.output);
      process.exitCode = result.code;
    })
    .catch((cause) => {
      console.error(`devkit failed: ${(cause as Error).message}`);
      process.exitCode = 2;
    });
}
