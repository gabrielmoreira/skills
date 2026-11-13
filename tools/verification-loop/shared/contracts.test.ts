import assert from "node:assert/strict";
import { access, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CONTRACT_IDS, parseContract } from "./contracts.ts";
import { readValidatedJson, writeValidatedJson } from "./json.ts";

const report = {
  command: "lint",
  generatedAt: "2026-09-20T00:00:00.000Z",
  resultRef: "sha256:abc",
  summary: {},
  failures: [],
};

test("every contract id is unversioned and live exactly once", () => {
  assert.ok(
    CONTRACT_IDS.length >= 12,
    `expected the full contract set, got ${CONTRACT_IDS.length}`,
  );
  for (const id of CONTRACT_IDS) {
    assert.match(id, /^vloop\/[a-z-]+$/, `${id} must be unversioned`);
  }
});

test("a valid document parses and an invalid one names the failing path", () => {
  const good = parseContract("vloop/report", report);
  assert.equal(good.ok, true);
  const bad = parseContract("vloop/report", { command: "lint" });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length > 0);
  assert.ok(
    bad.errors.every((issue) => issue.path.startsWith("$")),
    `paths must be pointers: ${JSON.stringify(bad.errors)}`,
  );
});

test("unknown keys survive the round trip instead of being dropped", () => {
  const parsed = parseContract("vloop/report", { ...report, fromNewerProducer: 7 });
  assert.equal(parsed.ok, true);
  assert.equal((parsed.data as Record<string, unknown>).fromNewerProducer, 7);
});

test("a nested attempt cannot be an empty object inside an otherwise valid run", () => {
  const sample = {
    id: "correct-change#1",
    scenario: "correct-change-that-should-end-with-no-findings",
    target: "skill:evidence-backed-review",
    arm: "single",
    status: "concluded",
    durationMs: 1200,
    stopReason: "stop",
    answerRef: "sha256:abc",
    attempts: [{}],
    failures: [],
    verifier: null,
    quality: { decided: 2, met: 2, unknown: [], score: 1 },
  };
  const run = {
    ranAt: "2026-09-20T00:00:00.000Z",
    command: "evaluate",
    model: "splash-mac/incoai/Qwen3.8-27B-Splash",
    targets: ["skill:evidence-backed-review"],
    samples: [sample],
    failures: [],
    judge: { host: "api.typesafe.ai", model: "jev-latest" },
  };
  assert.equal(
    parseContract("vloop/run", { ...run, samples: [{ ...sample, attempts: [] }] }).ok,
    true,
  );
  const parsed = parseContract("vloop/run", run);
  assert.equal(parsed.ok, false);
  assert.ok(
    parsed.errors.some((issue) => issue.path.includes("attempts")),
    `expected an attempts path, got ${JSON.stringify(parsed.errors)}`,
  );
});

test("a failure kind outside the taxonomy is rejected", () => {
  const parsed = parseContract("vloop/failure", {
    stage: "evaluate",
    kind: "vibes",
    retryable: false,
    attempt: 1,
    message: "nope",
  });
  assert.equal(parsed.ok, false);
  assert.ok(parsed.errors.some((issue) => issue.path.includes("kind")));
});

test("a rule target without its path is rejected", () => {
  const parsed = parseContract("vloop/scenario", {
    id: "s1",
    prompt: "Fix the retry budget.",
    target: { kind: "rule" },
  });
  assert.equal(parsed.ok, false);
});

test("scenario criteria accept explicit process and content kinds beside legacy strings", () => {
  const criteria = {
    must: ["Names the boundary", { text: "Runs red before editing", kind: "process" }],
    mustNot: [{ text: "Invents a compatibility requirement", kind: "content" }],
  };
  const parsed = parseContract("vloop/scenario", {
    id: "criterion-kinds",
    target: { kind: "skill", skill: "demo" },
    task: "Fix the boundary.",
    criteria,
    partition: "development",
  });
  assert.equal(
    parsed.ok,
    true,
    `valid criterion shapes rejected: ${JSON.stringify(parsed.errors)}`,
  );
  if (parsed.ok) assert.deepEqual(parsed.data.criteria, criteria);
});

test("scenario criteria reject an unknown kind at the offending criterion path", () => {
  const parsed = parseContract("vloop/scenario", {
    id: "invalid-criterion-kind",
    target: { kind: "skill", skill: "demo" },
    task: "Fix the boundary.",
    criteria: { must: [{ text: "Runs red before editing", kind: "timing" }], mustNot: [] },
    partition: "development",
  });
  assert.equal(parsed.ok, false);
  assert.ok(parsed.errors.some((issue) => issue.path.startsWith("$.criteria.must[0]")));
});

test("a non-positive sample count is rejected", () => {
  const parsed = parseContract("vloop/eval-manifest", {
    skill: "evidence-backed-review",
    defaults: { samples: 0 },
    scenarios: [],
  });
  assert.equal(parsed.ok, false);
  assert.ok(parsed.errors.some((issue) => issue.path.includes("samples")));
});
test("fixture contract requires workspace and verifier paths", () => {
  assert.equal(
    parseContract("vloop/fixture", {
      id: "payment-client",
      workspace: "fixtures/payment-client",
      verifier: "verifiers/payment-client.ts",
    }).ok,
    true,
  );
  for (const fixture of [
    { id: "payment-client", verifier: "verifiers/payment-client.ts" },
    { id: "payment-client", workspace: "fixtures/payment-client" },
    { id: "", workspace: "fixtures/payment-client", verifier: "verifiers/payment-client.ts" },
  ]) {
    const parsed = parseContract("vloop/fixture", fixture);
    assert.equal(parsed.ok, false);
    assert.ok(parsed.errors.length > 0);
  }
});

test("router index requires named skills and descriptions", () => {
  const valid = parseContract("vloop/router-index", {
    entries: [{ skill: "typescript-skills", description: "TypeScript decisions." }],
  });
  assert.equal(valid.ok, true);
  for (const index of [
    { entries: [{ skill: "typescript-skills" }] },
    { entries: [{ skill: "", description: "TypeScript decisions." }] },
    { entries: "typescript-skills" },
  ]) {
    const parsed = parseContract("vloop/router-index", index);
    assert.equal(parsed.ok, false);
    assert.ok(parsed.errors.length > 0);
  }
});

test("the JSON boundary refuses to write an invalid document and leaves no file", async () => {
  const dir = await mkdtemp(join(tmpdir(), "vloop-json-"));
  const file = join(dir, "report.json");
  try {
    await assert.rejects(
      writeValidatedJson("vloop/report", file, { command: "lint" }),
      (error: Error & { code?: string }) => error.code === "CONTRACT_INVALID",
    );
    await assert.rejects(access(file));

    await writeValidatedJson("vloop/report", file, report);
    assert.deepEqual(await readValidatedJson("vloop/report", file), report);

    await writeFile(file, JSON.stringify({ command: "lint" }));
    await assert.rejects(
      readValidatedJson("vloop/report", file),
      (error: Error & { code?: string }) => error.code === "CONTRACT_INVALID",
    );
    assert.match(await readFile(file, "utf8"), /lint/, "a rejected read must not delete the file");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("report control exits are numeric observations, not unvalidated pass claims", () => {
  const input = {
    ...report,
    summary: {
      verifierControls: {
        demo: {
          s1: {
            wrong: { exitCode: 1, output: "rejected" },
            right: { exitCode: 0, output: "accepted" },
          },
        },
      },
    },
  };
  assert.equal(parseContract("vloop/report", input).ok, true);
  const invalid = parseContract("vloop/report", {
    ...report,
    summary: {
      verifierControls: {
        demo: {
          s1: {
            wrong: { exitCode: "1", output: "rejected" },
            right: { exitCode: 0, output: "accepted" },
          },
        },
      },
    },
  });
  assert.equal(invalid.ok, false);
  assert.ok(
    invalid.errors.some(
      (issue) => issue.path === "$.summary.verifierControls.demo.s1.wrong.exitCode",
    ),
  );
});
