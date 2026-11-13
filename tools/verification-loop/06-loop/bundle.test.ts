import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { loadSkillBundle, scenariosFor } from "./bundle.ts";
import { resolveInside } from "../shared/index.ts";

const scenarioModule = (id: string, target: string): string =>
  `const scenarios = [
  {
    id: ${JSON.stringify(id)},
    target: { kind: "rule", path: ${JSON.stringify(target)} },
    task: "review the change",
    criteria: { must: ["names the defect"], mustNot: ["invents one"] },
    fixture: "planted-defect",
    verifier: "verifiers/check.sh",
  },
];
export default scenarios;
`;

async function skillWith(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "vloop-bundle-"));
  await mkdir(join(root, "demo", "evals"), { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(root, "demo", "evals", name), content);
  }
  return root;
}

const manifest = (development: string[], confirmation: string[]): string =>
  `const manifest = ${JSON.stringify(
    {
      skill: "demo",
      groups: ["review"],
      scenarios: { development, confirmation },
      defaults: { models: ["m"], samples: 4, timeoutSeconds: 600 },
    },
    null,
    2,
  )};
export default manifest;
`;

test("loadSkillBundle: the manifest owns the partition and the rule keeps its path", async () => {
  const root = await skillWith({
    "manifest.ts": manifest(["dev.ts"], ["conf.ts"]),
    "dev.ts": scenarioModule("dev-one", "rules/claims.md"),
    "conf.ts": scenarioModule("conf-one", "rules/claims.md"),
  });
  const bundle = await loadSkillBundle(root, "demo");
  assert.deepEqual(
    bundle.scenarios.map((scenario) => [scenario.id, scenario.partition]),
    [
      ["dev-one", "development"],
      ["conf-one", "confirmation"],
    ],
  );
  const [first] = bundle.scenarios;
  assert.equal(first!.target.kind === "rule" && first!.target.path, "rules/claims.md");
  assert.equal(first!.fixture, "planted-defect");
  assert.equal(first!.verifier, "verifiers/check.sh");
  assert.equal(bundle.manifest.defaults.samples, 4);
});

test("loadSkillBundle: a scenario violating its contract names the file and index", async () => {
  const root = await skillWith({
    "manifest.ts": manifest(["dev.ts"], []),
    "dev.ts": `export default [{ id: "no-task", target: { kind: "skill" }, criteria: { must: [], mustNot: [] } }];\n`,
  });
  await assert.rejects(
    async () => await loadSkillBundle(root, "demo"),
    (error: Error & { issues?: { path: string }[] }) => {
      assert.ok(
        error.issues?.some((issue) => issue.path.startsWith("dev.ts[0]")),
        error.message,
      );
      return true;
    },
  );
});

test("loadSkillBundle: a duplicate scenario id is rejected rather than counted twice", async () => {
  const root = await skillWith({
    "manifest.ts": manifest(["a.ts", "b.ts"], []),
    "a.ts": scenarioModule("same-id", "rules/one.md"),
    "b.ts": scenarioModule("same-id", "rules/one.md"),
  });
  await assert.rejects(async () => await loadSkillBundle(root, "demo"), /duplicate scenario id/);
});

test("loadSkillBundle: a skill without a manifest is a configuration failure, not an empty run", async () => {
  const root = await skillWith({});
  await assert.rejects(
    async () => await loadSkillBundle(root, "demo"),
    (error: Error & { kind?: string }) => error.kind === "configuration",
  );
});

test("resolveInside refuses a path that leaves the skill", () => {
  assert.equal(resolveInside("skills/demo/evals", "dev.ts").endsWith("dev.ts"), true);
  assert.throws(() => resolveInside("skills/demo/evals", "../../other/evals/dev.ts"), /escapes/);
});

test("scenariosFor keeps rule scope instead of returning the whole skill", async () => {
  const root = await skillWith({
    "manifest.ts": manifest(["a.ts", "b.ts"], []),
    "a.ts": scenarioModule("rule-a", "rules/one.md"),
    "b.ts": scenarioModule("rule-b", "rules/two.md"),
  });
  const bundle = await loadSkillBundle(root, "demo");
  assert.deepEqual(
    scenariosFor(bundle, { kind: "rule", path: "rules/two.md" }).map((s) => s.id),
    ["rule-b"],
  );
  assert.deepEqual(scenariosFor(bundle, { kind: "skill" }), []);
});

test("loadSkillBundle refuses scenario metadata that overrides its manifest partition", async () => {
  const root = await skillWith({
    "manifest.ts": manifest(["dev.ts"], []),
    "dev.ts": scenarioModule("partition-spoof", "rules/one.md").replace(
      'task: "review the change",',
      'task: "review the change", partition: "confirmation",',
    ),
  });
  await assert.rejects(loadSkillBundle(root, "demo"), /partition/);
});

test("loadSkillBundle refuses fixture and verifier paths outside the skill", async () => {
  // A fixture is resolved under `evals/fixtures`, a verifier under `evals`.
  for (const [field, path] of [
    ["fixture", "../../../outside"],
    ["verifier", "../../outside"],
  ]) {
    const root = await skillWith({
      "manifest.ts": manifest(["dev.ts"], []),
      "dev.ts": `export default [{
        id: "escape", target: { kind: "skill" }, task: "review",
        criteria: { must: [], mustNot: [] }, ${field}: "${path}"
      }];`,
    });
    await assert.rejects(loadSkillBundle(root, "demo"), /escapes/);
  }
});

test("loadSkillBundle accepts a fixture in a topic folder of the same skill", async () => {
  const root = await skillWith({
    "manifest.ts": manifest(["dev.ts"], []),
    "dev.ts": `export default [{
      id: "topic", target: { kind: "skill" }, task: "review",
      criteria: { must: [], mustNot: [] }, fixture: "../../topic/evals/fixtures/topic"
    }];`,
  });
  const bundle = await loadSkillBundle(root, "demo");
  assert.equal(bundle.scenarios[0]?.fixture, "../../topic/evals/fixtures/topic");
});
