/**
 * Loading a skill's evals: manifest first, then only what it lists.
 *
 * Spec: 06-loop/PSEUDO.md ("Inputs"). Eval data is hand-authored, so it is a
 * typed module rather than JSON: a typo is caught while the file is written.
 * The contract still runs on load, because a type annotation is erased before
 * the value reaches a runner.
 */
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  ContractError,
  parseContract,
  resolveInside,
  type EvalManifest,
  type Scenario,
} from "../shared/index.ts";

export type SkillBundle = {
  skill: string;
  dir: string;
  manifest: EvalManifest;
  scenarios: Scenario[];
};

export type BundleDeps = {
  /** Injected in tests; the real one imports the module from disk. */
  load?: (path: string) => Promise<{ default?: unknown }>;
};

const importModule = async (path: string): Promise<{ default?: unknown }> =>
  (await import(pathToFileURL(path).href)) as { default?: unknown };

/** Read and validate one skill's manifest alone, without loading its scenarios. */
export async function loadEvalManifest(
  root: string,
  name: string,
  deps: BundleDeps = {},
): Promise<EvalManifest> {
  const load = deps.load ?? importModule;
  const manifestPath = join(root, name, "evals", "manifest.ts");
  if (
    !(await stat(manifestPath).then(
      () => true,
      () => false,
    ))
  ) {
    const error = new Error(`no eval manifest for ${name}: ${manifestPath}`) as Error & {
      kind: string;
    };
    error.kind = "configuration";
    throw error;
  }
  const manifestModule = await load(manifestPath);
  const manifestResult = parseContract("vloop/eval-manifest", manifestModule.default);
  if (!manifestResult.ok) throw new ContractError("vloop/eval-manifest", manifestResult.errors);
  return manifestResult.data;
}

/** Read one skill's manifest and every scenario module it lists. */
export async function loadSkillBundle(
  root: string,
  name: string,
  deps: BundleDeps = {},
): Promise<SkillBundle> {
  const load = deps.load ?? importModule;
  const dir = join(root, name, "evals");
  const manifest = await loadEvalManifest(root, name, deps);

  const scenarios: Scenario[] = [];
  const seen = new Set<string>();
  for (const partition of ["development", "confirmation"] as const) {
    for (const file of manifest.scenarios[partition]) {
      const modulePath = resolveInside(dir, file);
      const loaded = await load(modulePath);
      const list = Array.isArray(loaded.default) ? loaded.default : [];
      if (list.length === 0) {
        throw new ContractError("vloop/scenario", [
          { path: `$.${partition}`, message: `${file} exports no scenario` },
        ]);
      }
      for (const [index, raw] of list.entries()) {
        if (raw && typeof raw === "object" && "partition" in raw) {
          throw new ContractError("vloop/scenario", [
            { path: `${file}[${index}].partition`, message: "partition belongs to the manifest" },
          ]);
        }
        const result = parseContract("vloop/scenario", { partition, ...(raw as object) });
        if (!result.ok) {
          throw new ContractError(
            "vloop/scenario",
            result.errors.map((issue) => ({
              path: `${file}[${index}]${issue.path.slice(1)}`,
              message: issue.message,
            })),
          );
        }
        if (seen.has(result.data.id)) {
          throw new ContractError("vloop/scenario", [
            { path: `${file}[${index}].id`, message: `duplicate scenario id ${result.data.id}` },
          ]);
        }
        // A fixture resolves under `evals/fixtures` (the runner's convention) and
        // may sit in a topic folder of the same skill; verifier and controls stay in `evals`.
        if (result.data.fixture)
          resolveInside(join(root, name), join("evals", "fixtures", result.data.fixture));
        for (const path of [result.data.verifier, result.data.controls]) {
          if (path) resolveInside(dir, path);
        }
        seen.add(result.data.id);
        scenarios.push({ ...result.data, target: { ...result.data.target, skill: name } });
      }
    }
  }
  return { skill: name, dir, manifest, scenarios };
}

/** The scenarios that apply to one target, keeping rule scope intact. */
export function scenariosFor(
  bundle: SkillBundle,
  target: { kind: "skill" | "rule"; path?: string },
): Scenario[] {
  return bundle.scenarios.filter((scenario) => {
    if (scenario.target.kind !== target.kind) return false;
    if (scenario.target.kind !== "rule") return true;
    return scenario.target.path === target.path;
  });
}
