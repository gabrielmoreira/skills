/**
 * Selector expansion: one skill, one rule, a group, or everything.
 *
 * Spec: 06-loop/PSEUDO.md ("Selectors"). Group membership is declared by the
 * skill's own eval manifest, so there is no second registry to drift from it.
 */
import { readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { validated } from "./json.ts";

export type Target =
  | { kind: "skill"; skill: string }
  | { kind: "rule"; skill: string; path: string };

export type SelectOptions = { selectors?: string[]; root?: string };

/** Expand selector expressions into targets, in order, without duplicates. */
export async function selectTargets({
  selectors = ["all"],
  root = "skills",
}: SelectOptions = {}): Promise<Target[]> {
  const targets: Target[] = [];
  const seen = new Set<string>();
  let skillsOnDisk: string[] | null = null;

  const add = (target: Target): void => {
    const key =
      target.kind === "rule" ? `rule:${target.skill}/${target.path}` : `skill:${target.skill}`;
    if (seen.has(key)) return;
    seen.add(key);
    targets.push(target);
  };

  const allSkills = async (): Promise<string[]> => {
    if (skillsOnDisk) return skillsOnDisk;
    try {
      const entries = await readdir(root, { withFileTypes: true });
      skillsOnDisk = entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
    } catch {
      skillsOnDisk = [];
    }
    return skillsOnDisk;
  };

  for (const raw of selectors) {
    const selector = raw.trim();
    if (selector === "all") {
      for (const skill of await allSkills()) add({ kind: "skill", skill });
      continue;
    }
    if (selector.startsWith("rule:")) {
      const [skill, ...rest] = selector.slice("rule:".length).split("/");
      const path = rest.join("/");
      if (!skill || !path) throw new Error(`rule selector needs skill and rule path: ${selector}`);
      // `rule:skill/name.md` is shorthand for `rules/name.md`; a path that already
      // names a `rules/` folder (top-level or in a topic) is taken as written.
      const named = path.startsWith("rules/") || path.includes("/rules/");
      add({ kind: "rule", skill, path: named ? path : `rules/${path}` });
      continue;
    }
    if (selector.startsWith("group:")) {
      const group = selector.slice("group:".length);
      for (const skill of await allSkills()) {
        const path = resolve(root, skill, "evals", "manifest.ts");
        try {
          await stat(path);
        } catch (cause) {
          if ((cause as NodeJS.ErrnoException).code === "ENOENT") continue;
          throw cause;
        }
        const loaded = await import(pathToFileURL(path).href);
        const manifest = validated("vloop/eval-manifest", loaded.default);
        if (manifest.groups.includes(group)) add({ kind: "skill", skill });
      }
      continue;
    }
    add({
      kind: "skill",
      skill: selector.startsWith("skill:") ? selector.slice("skill:".length) : selector,
    });
  }

  return targets;
}
