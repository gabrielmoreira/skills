/** Execute one verifier on one disposable workspace overlay; no good/bad decision here. */
import { execFile } from "node:child_process";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import type { VerifierExecution } from "./contracts.ts";

const execute = promisify(execFile);

export async function executeVerifierOverlay(
  fixture: string,
  overlay: string,
  verifier: string,
): Promise<VerifierExecution> {
  const scratch = await mkdtemp(join(tmpdir(), "vloop-verifier-"));
  const workspace = join(scratch, "workspace");
  try {
    await cp(fixture, workspace, { recursive: true });
    await cp(overlay, workspace, { recursive: true, force: true });
    const extension = extname(verifier);
    const executable = extension === ".sh" ? "bash" : process.execPath;
    if (![".mjs", ".cjs", ".js", ".ts", ".sh"].includes(extension)) {
      return {
        exitCode: null,
        output: "",
        failure: { code: "UNSUPPORTED_VERIFIER", message: extension },
      };
    }
    try {
      const { stdout, stderr } = await execute(executable, [verifier], {
        cwd: workspace,
        timeout: 10_000,
        maxBuffer: 1024 * 1024,
      });
      return { exitCode: 0, output: stdout + stderr };
    } catch (cause) {
      if (cause && typeof cause === "object" && "code" in cause && typeof cause.code === "number") {
        const stdout = "stdout" in cause && typeof cause.stdout === "string" ? cause.stdout : "";
        const stderr = "stderr" in cause && typeof cause.stderr === "string" ? cause.stderr : "";
        return { exitCode: cause.code, output: stdout + stderr };
      }
      const code =
        cause && typeof cause === "object" && "code" in cause && typeof cause.code === "string"
          ? cause.code
          : "EXECUTION_FAILED";
      return { exitCode: null, output: "", failure: { code, message: String(cause) } };
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
