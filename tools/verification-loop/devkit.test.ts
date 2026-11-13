import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "devkit.ts");

function run(args: string[], env: NodeJS.ProcessEnv = process.env) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    env,
    timeout: 60_000,
  });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
}

const scratch = (): string => mkdtempSync(join(tmpdir(), "devkit-"));
const models = (selector?: string) => ({
  $contract: "vloop/omp-models",
  models: [{ id: "a", provider: "p", ...(selector ? { selector } : {}) }],
});

test("usage: help exits 0, unknown command and option exit 2", () => {
  assert.equal(run(["--help"]).code, 0);
  const command = run(["frobnicate"]);
  assert.equal(command.code, 2);
  assert.match(command.out, /unknown command: frobnicate/);
  const option = run(["env", "--nope"]);
  assert.equal(option.code, 2);
  assert.match(option.out, /unknown option: --nope/);
});

test("contracts lists live ids one per line and prints a JSON Schema by id", () => {
  const list = run(["contracts"]);
  assert.equal(list.code, 0);
  assert.match(list.out, /^ {2}vloop\/run$/m);
  const schema = run(["contracts", "--id", "vloop/omp-models"]);
  assert.equal(schema.code, 0);
  assert.match(schema.out, /"models"/);
  assert.equal(run(["contracts", "--id", "vloop/nope"]).code, 2);
});

test("validate passes a conforming artifact and names the failing path otherwise", () => {
  const dir = scratch();
  const good = join(dir, "good.json");
  const bad = join(dir, "bad.json");
  writeFileSync(good, JSON.stringify(models("p/a")));
  writeFileSync(bad, JSON.stringify(models()));
  assert.equal(run(["validate", good]).code, 0);
  const failed = run(["validate", bad]);
  assert.equal(failed.code, 1);
  assert.match(failed.out, /\$\.models\[0\]\.selector/);
  assert.equal(
    run(["validate", good, "--as", "vloop/run"]).code,
    1,
    "--as overrides the declared contract",
  );
});

test("drift reports every stored artifact that no longer matches its contract", () => {
  const dir = scratch();
  writeFileSync(join(dir, "good.json"), JSON.stringify(models("p/a")));
  writeFileSync(join(dir, "stale.json"), JSON.stringify(models()));
  const result = run(["drift", dir]);
  assert.equal(result.code, 1);
  assert.match(result.out, /2 JSON artifact\(s\), 1 issue\(s\)/);
  assert.match(result.out, /stale\.json/);
  assert.equal(run(["drift", scratch()]).code, 0);
  assert.equal(run(["drift", join(dir, "missing")]).code, 2);
});

test("instruments lists registry entries with their status", () => {
  const result = run(["instruments"]);
  assert.equal(result.code, 0);
  assert.match(result.out, /result-judging: validated/);
});

test("env reports the Jev key by presence only, never its value", { timeout: 60_000 }, () => {
  const secret = "sk-devkit-test-secret";
  const result = run(["env"], {
    ...process.env,
    TYPESAFE_AI_API_KEY: secret,
    VLOOP_JUDGE_ENDPOINT: "https://judge.invalid/v1",
    HOME: scratch(),
    USERPROFILE: scratch(),
  });
  assert.match(result.out, /\[present\] Jev key/);
  assert.doesNotMatch(result.out, new RegExp(secret));
});

test("env names the judge it probed and only its classified state", { timeout: 60_000 }, () => {
  const foreign = run(["env"], {
    ...process.env,
    HOME: scratch(),
    USERPROFILE: scratch(),
    VLOOP_JUDGE_ENDPOINT: "https://judge.invalid/secret-path?token=x",
    VLOOP_JUDGE_MODEL: "winnow:e4b",
  });
  assert.match(
    foreign.out,
    /\[missing\] Judge \(judge\.invalid, winnow:e4b\): JUDGE_HOST_REFUSED$/m,
  );
  assert.doesNotMatch(foreign.out, /secret-path|token=/);
  assert.notEqual(foreign.code, 0);
});

test("nothing imports devkit", () => {
  const offenders = (readdirSync(here, { recursive: true }) as string[])
    .filter((file) => file.endsWith(".ts") && !/devkit(\.test)?\.ts$/.test(file))
    .filter((file) => /["'][^"']*devkit(\.ts)?["']/.test(readFileSync(join(here, file), "utf8")));
  assert.deepEqual(offenders, []);
});
