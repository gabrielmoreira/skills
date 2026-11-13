/**
 * The file boundary: nothing enters or leaves as JSON without its contract.
 *
 * Spec: AGENTS.md ("Contracts"). An invalid document stops the command before
 * any network or model call, and a rejected write leaves no partial file.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { type ContractId, type ContractIssue, type Contract, parseContract } from "./contracts.ts";

export class ContractError extends Error {
  code = "CONTRACT_INVALID";
  contract: ContractId;
  issues: ContractIssue[];
  constructor(contract: ContractId, issues: ContractIssue[]) {
    super(
      `${contract} contract invalid: ${issues.map((i) => `${i.path} ${i.message}`).join("; ")}`,
    );
    this.contract = contract;
    this.issues = issues;
  }
}

/** Read a file as text with a named error, so callers report the path, not a stack. */
export async function readText(path: string): Promise<string> {
  try {
    return await readFile(path, "utf8");
  } catch {
    const error = new Error(`cannot read ${path}`) as Error & { code?: string };
    error.code = "READ_FAILED";
    throw error;
  }
}

/**
 * Validate a value the process just built, before it is returned or written.
 *
 * A producer that only validates on write hands an invalid object to whoever
 * called it first, which is where the error is hardest to place.
 */
export function validated<K extends ContractId>(id: K, value: unknown): Contract<K> {
  const result = parseContract(id, value);
  if (!result.ok) throw new ContractError(id, result.errors);
  return result.data;
}

/** Read and validate a persisted contract before a runner consumes it. */
export async function readValidatedJson<K extends ContractId>(
  id: K,
  path: string,
): Promise<Contract<K>> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, "utf8"));
  } catch {
    throw new ContractError(id, [{ path: "$", message: `invalid JSON in ${path}` }]);
  }
  const result = parseContract(id, raw);
  if (!result.ok) throw new ContractError(id, result.errors);
  return result.data;
}

/** Validate a contract before persisting it. */
export async function writeValidatedJson<K extends ContractId>(
  id: K,
  path: string,
  value: unknown,
): Promise<Contract<K>> {
  const result = parseContract(id, value);
  if (!result.ok) throw new ContractError(id, result.errors);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(result.data, null, 2)}\n`);
  return result.data;
}
