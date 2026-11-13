/**
 * Reading a past version without touching the working tree.
 *
 * Spec: 06-loop/PSEUDO.md ("Paired baseline"). Comparison never checks out and
 * never stashes: uncommitted work is the candidate arm, so destroying it would
 * destroy the measurement.
 */
import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export type GitDeps = { cwd?: string; exec?: typeof run };

/** Read one file at a git ref. `worktree` is not a ref: callers read the file directly. */
export async function readGitRef(
  ref: string,
  filePath: string,
  deps: GitDeps = {},
): Promise<string> {
  const exec = deps.exec ?? run;
  const posixPath = filePath.replaceAll("\\", "/");
  try {
    const { stdout } = await exec("git", ["show", `${ref}:${posixPath}`], { cwd: deps.cwd });
    return stdout;
  } catch (cause) {
    const error = new Error(
      `cannot read ${posixPath} at git ref ${ref}: ${(cause as Error).message}`,
    ) as Error & { code?: string; kind?: string };
    error.code = "GIT_SHOW_FAILED";
    error.kind = "configuration";
    throw error;
  }
}

/** List the files a ref carries under a directory prefix. */
export async function listGitRef(
  ref: string,
  prefix: string,
  deps: GitDeps = {},
): Promise<string[]> {
  const exec = deps.exec ?? run;
  const posixPrefix = prefix.replaceAll("\\", "/").replace(/\/$/, "");
  try {
    const { stdout } = await exec("git", ["ls-tree", "-r", "--name-only", ref, `${posixPrefix}/`], {
      cwd: deps.cwd,
    });
    return stdout
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } catch (cause) {
    const error = new Error(
      `cannot list ${posixPrefix} at git ref ${ref}: ${(cause as Error).message}`,
    ) as Error & { code?: string; kind?: string };
    error.code = "GIT_LS_TREE_FAILED";
    error.kind = "configuration";
    throw error;
  }
}

/**
 * Materialize a ref's copy of a directory into `destination`, so an arm reads
 * real files without the repository ever leaving its current state.
 */
export async function materializeGitRef(
  ref: string,
  prefix: string,
  destination: string,
  deps: GitDeps = {},
): Promise<string[]> {
  const files = await listGitRef(ref, prefix, deps);
  for (const file of files) {
    const target = join(
      destination,
      file.slice(prefix.replaceAll("\\", "/").replace(/\/$/, "").length + 1),
    );
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, await readGitRef(ref, file, deps));
  }
  return files;
}
