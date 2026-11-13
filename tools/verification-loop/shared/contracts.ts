/**
 * Every persisted or ingested shape, declared once.
 *
 * Spec: AGENTS.md ("Contracts"). Zod gives the runtime check and the static
 * type from the same declaration, so a contract cannot drift from the code
 * reading it. One live version per contract: changing a shape migrates every
 * producer and consumer in the same change.
 *
 * Objects are loose on purpose: an unknown key from a newer producer is
 * carried through rather than silently dropped.
 */
import { z } from "zod";

const iso = z.string().min(1);
const nonEmpty = z.string().min(1);
const count = z.number().int().nonnegative();

export const OmpModels = z.looseObject({
  models: z.array(
    z.looseObject({
      id: nonEmpty,
      provider: nonEmpty,
      selector: nonEmpty,
    }),
  ),
});
export type OmpModels = z.infer<typeof OmpModels>;

export const OmpTraceEvent = z.looseObject({
  type: nonEmpty,
  toolCallId: z.string().optional(),
  toolName: z.string().optional(),
  args: z
    .looseObject({
      path: z.string().optional(),
      command: z.string().optional(),
      input: z.string().optional(),
    })
    .optional(),
  isError: z.boolean().optional(),
  result: z
    .looseObject({
      content: z
        .array(
          z.looseObject({
            type: nonEmpty,
            text: z.string().optional(),
          }),
        )
        .optional(),
    })
    .optional(),
});
export type OmpTraceEvent = z.infer<typeof OmpTraceEvent>;

export const VerifierExecution = z.looseObject({
  exitCode: z.number().int().nullable(),
  output: z.string(),
  failure: z.looseObject({ code: nonEmpty, message: z.string() }).optional(),
});
export type VerifierExecution = z.infer<typeof VerifierExecution>;

export const VerifierControlObservation = z.looseObject({
  wrong: VerifierExecution.optional(),
  right: VerifierExecution.optional(),
  missing: nonEmpty.optional(),
  error: nonEmpty.optional(),
});
export type VerifierControlObservation = z.infer<typeof VerifierControlObservation>;

export const Failure = z.looseObject({
  stage: nonEmpty,
  kind: z.enum([
    "timeout",
    "model",
    "transport",
    "jev",
    "process",
    "contract",
    "verifier",
    "configuration",
    "unknown",
  ]),
  retryable: z.boolean(),
  attempt: z.number().int().positive(),
  message: nonEmpty,
});

export const Attempt = z.looseObject({
  attempt: z.number().int().positive(),
  stage: nonEmpty,
  status: z.enum(["succeeded", "failed", "truncated"]),
  startedAt: iso,
  durationMs: z.number().nonnegative(),
  model: z.string().nullable().optional(),
  failure: Failure.nullable().optional(),
});

export const Target = z.discriminatedUnion("kind", [
  z.looseObject({ kind: z.literal("skill"), skill: nonEmpty.optional() }),
  z.looseObject({ kind: z.literal("rule"), path: nonEmpty, skill: nonEmpty.optional() }),
]);

export const Criterion = z.union([
  nonEmpty,
  z.looseObject({ text: nonEmpty, kind: z.enum(["process", "content"]) }),
]);
export type Criterion = z.infer<typeof Criterion>;

/** Legacy text criteria judge answer content unless a kind is explicit. */
export function normalizeCriterion(criterion: Criterion): {
  text: string;
  kind: "process" | "content";
} {
  return typeof criterion === "string" ? { text: criterion, kind: "content" } : criterion;
}

export const Scenario = z.looseObject({
  id: nonEmpty,
  target: Target,
  task: nonEmpty,
  criteria: z.looseObject({
    must: z.array(Criterion),
    mustNot: z.array(Criterion),
  }),
  partition: z.enum(["development", "confirmation"]),
  fixture: nonEmpty.optional(),
  verifier: nonEmpty.optional(),
  controls: nonEmpty.optional(),
  tags: z.array(nonEmpty).optional(),
});

export const EvalManifest = z.looseObject({
  skill: nonEmpty,
  groups: z.array(nonEmpty),
  scenarios: z.looseObject({
    development: z.array(nonEmpty),
    confirmation: z.array(nonEmpty),
  }),
  defaults: z.looseObject({
    models: z.array(nonEmpty).min(1),
    samples: z.number().int().positive(),
    timeoutSeconds: z.number().int().positive(),
  }),
});

export const Fixture = z.looseObject({
  id: nonEmpty,
  workspace: nonEmpty,
  verifier: nonEmpty,
});

export const RouterIndex = z.looseObject({
  entries: z.array(z.looseObject({ skill: nonEmpty, description: nonEmpty })),
});

/**
 * What phase 5 decided about one concluded answer.
 *
 * `score` is null whenever nothing was decided, because an undecided
 * criterion enters no denominator and an empty denominator is not a zero.
 */
export const SampleQuality = z.looseObject({
  decided: count,
  met: count,
  unknown: z.array(z.string()),
  score: z.number().min(0).max(1).nullable(),
});

export const Sample = z.looseObject({
  id: nonEmpty,
  scenario: nonEmpty,
  target: nonEmpty,
  arm: z.enum(["single", "baseline", "candidate"]),
  status: z.enum(["concluded", "truncated", "lost", "error"]),
  durationMs: z.number().nonnegative(),
  startedAt: iso.optional(),
  endedAt: iso.optional(),
  lastProgressAt: iso.nullable().optional(),
  infrastructure: z.boolean().optional(),
  infrastructureReason: nonEmpty.optional(),
  suspectedStall: z.boolean().optional(),
  stopReason: z.string().nullable(),
  answerRef: z.string().nullable(),
  transcriptPath: z.string().nullish(),
  attempts: z.array(Attempt),
  failures: z.array(Failure),
  verifier: z.looseObject({ passed: z.boolean(), evidence: z.string() }).nullable(),
  quality: SampleQuality.nullable(),
  /** Present when a cache was used: whether this sample was reused and under which key. */
  cache: z.looseObject({ hit: z.boolean(), key: nonEmpty }).optional(),
});

const JudgeIdentity = z.looseObject({ host: nonEmpty, model: nonEmpty });

export const ModelPreflight = z.looseObject({
  host: nonEmpty.nullable(),
  model: nonEmpty,
  status: z.literal("ready"),
  checkedAt: iso,
  readyMs: z.number().nonnegative().optional(),
});
export type ModelPreflight = z.infer<typeof ModelPreflight>;

export const Run = z.looseObject({
  ranAt: iso,
  command: z.enum(["evaluate", "compare", "optimize"]),
  model: nonEmpty,
  partition: z.enum(["development", "confirmation"]).optional(),
  preflight: ModelPreflight.optional(),
  targets: z.array(nonEmpty).min(1),
  samples: z.array(Sample),
  failures: z.array(Failure),
  judge: JudgeIdentity,
  provenance: z.looseObject({}).optional(),
});

/**
 * A finding as the instruments actually emit it: the check that fired, how bad
 * it is, where, and why. `probability` is present only where Jev decided it,
 * and is absent rather than guessed for a static check.
 */
export const FindingShape = z.looseObject({
  checkId: nonEmpty,
  severity: z.enum(["defect", "flaw", "note"]),
  location: nonEmpty,
  message: z.string().optional(),
  detail: z.string().optional(),
  probability: z.number().min(0).max(1).optional(),
  kind: z.enum(["static", "semantic"]).optional(),
});

export const Verdict = z.looseObject({
  verdict: z.enum(["clean", "finding", "unknown"]),
  findings: z.array(FindingShape),
  evidence: z.array(z.string()),
  unknown: z.array(z.string()),
  meta: z.looseObject({ at: iso }),
});

export const MetricRecord = z.looseObject({
  at: iso,
  tool: nonEmpty,
  target: nonEmpty,
  latencyMs: z.number().nullable(),
  jevCalls: count,
  approxCostUsd: z.number().nonnegative(),
  verdict: z.enum(["clean", "finding", "unknown"]).nullable(),
  findings: z.array(z.unknown()),
  unknown: z.array(z.unknown()),
  inputs: z.array(z.looseObject({ name: nonEmpty, sha: nonEmpty, stored: nonEmpty })),
  judge: JudgeIdentity.nullable(),
});

const armTotals = z.looseObject({
  requested: count,
  concluded: count,
  truncated: count,
  lost: count,
  error: count,
});

const qualityTotals = z.looseObject({
  met: count,
  decided: count,
  unknown: count,
});

export const Comparison = z.looseObject({
  ranAt: iso,
  model: nonEmpty,
  partition: z.enum(["development", "confirmation"]).optional(),
  judge: JudgeIdentity,
  /** False when the judge model has not passed pair validation: quality may not decide. */
  decisive: z.boolean(),
  baseline: z.looseObject({ ref: nonEmpty, hashes: z.record(z.string(), z.string()) }),
  candidate: z.looseObject({ ref: nonEmpty, hashes: z.record(z.string(), z.string()) }),
  runRefs: z.array(nonEmpty).min(1),
  infrastructure: z.looseObject({ baseline: count, candidate: count }).optional(),
  suspectedStalls: z
    .array(
      Sample.pick({
        id: true,
        arm: true,
        target: true,
        startedAt: true,
        endedAt: true,
        lastProgressAt: true,
      }),
    )
    .optional(),
  completionDelta: z.looseObject({
    baseline: armTotals,
    candidate: armTotals,
    delta: z.number().nullable(),
  }),
  qualityDelta: z.looseObject({
    baseline: qualityTotals,
    candidate: qualityTotals,
    delta: z.number().nullable(),
  }),
  byTarget: z.array(
    z.looseObject({
      target: nonEmpty,
      infrastructure: z.looseObject({ baseline: count, candidate: count }).optional(),
      completion: z.looseObject({ baseline: armTotals, candidate: armTotals }),
      quality: z.looseObject({ baseline: qualityTotals, candidate: qualityTotals }),
    }),
  ),
  failures: z.array(Failure),
  scope: z.enum(["configuration-local", "transfer-confirmed"]),
});

export const Optimization = z.looseObject({
  ranAt: iso,
  target: nonEmpty,
  partition: z.enum(["development", "confirmation"]).optional(),
  budget: z.number().int().positive(),
  candidates: z.array(z.looseObject({ id: nonEmpty, path: nonEmpty, comparisonRef: nonEmpty })),
  retained: z.looseObject({ id: nonEmpty, reason: nonEmpty }).nullable(),
  failures: z.array(Failure),
});

export const Report = z.looseObject({
  command: nonEmpty,
  generatedAt: iso,
  resultRef: nonEmpty,
  summary: z.looseObject({
    verifierControls: z.record(nonEmpty, z.record(nonEmpty, VerifierControlObservation)).optional(),
  }),
  failures: z.array(Failure),
});

export const CONTRACTS = {
  "vloop/omp-models": OmpModels,
  "vloop/attempt": Attempt,
  "vloop/comparison": Comparison,
  "vloop/eval-manifest": EvalManifest,
  "vloop/failure": Failure,
  "vloop/fixture": Fixture,
  "vloop/metric-record": MetricRecord,
  "vloop/optimization": Optimization,
  "vloop/report": Report,
  "vloop/router-index": RouterIndex,
  "vloop/run": Run,
  "vloop/scenario": Scenario,
  "vloop/verdict": Verdict,
} as const;

/**
 * The type of each contract, under the same name as its schema.
 *
 * A value and a type may share a name, so `import { Scenario }` gives the
 * validator and `import type { Scenario }` gives the shape. Hand-authored
 * data files annotate their `export default` with these, which is how a typo
 * is caught while the file is written rather than when a run loads it.
 */
export type Attempt = z.infer<typeof Attempt>;
export type Comparison = z.infer<typeof Comparison>;
export type EvalManifest = z.infer<typeof EvalManifest>;
export type Failure = z.infer<typeof Failure>;
export type Fixture = z.infer<typeof Fixture>;
export type MetricRecord = z.infer<typeof MetricRecord>;
export type Optimization = z.infer<typeof Optimization>;
export type Report = z.infer<typeof Report>;
export type RouterIndex = z.infer<typeof RouterIndex>;
export type Run = z.infer<typeof Run>;
export type Sample = z.infer<typeof Sample>;
export type SampleQuality = z.infer<typeof SampleQuality>;
export type Scenario = z.infer<typeof Scenario>;
/**
 * A scenario as its own file declares it.
 *
 * The partition is missing on purpose: the manifest decides which list a file
 * belongs to, and a file that could also declare it could contradict it.
 */
export type ScenarioData = Omit<Scenario, "partition">;
export type Verdict = z.infer<typeof Verdict>;

export type ContractId = keyof typeof CONTRACTS;
export type Contract<K extends ContractId> = z.infer<(typeof CONTRACTS)[K]>;
export const CONTRACT_IDS = Object.keys(CONTRACTS).sort() as ContractId[];

export type ContractIssue = { path: string; message: string };
export type ParseResult<K extends ContractId> =
  | { ok: true; contract: K; data: Contract<K>; errors: [] }
  | { ok: false; contract: K; errors: ContractIssue[] };

const pointer = (path: PropertyKey[]): string =>
  path.reduce<string>(
    (acc, part) => (typeof part === "number" ? `${acc}[${part}]` : `${acc}.${String(part)}`),
    "$",
  );

/** Parse one persisted value against its contract; errors are data, never thrown. */
export function parseContract<K extends ContractId>(id: K, value: unknown): ParseResult<K> {
  const schema = CONTRACTS[id];
  if (!schema) {
    const error = new Error(`unknown vloop contract: ${String(id)}`);
    (error as Error & { code?: string }).code = "UNKNOWN_CONTRACT";
    throw error;
  }
  const result = schema.safeParse(value);
  if (result.success)
    return { ok: true, contract: id, data: result.data as Contract<K>, errors: [] };
  return {
    ok: false,
    contract: id,
    errors: result.error.issues.map((issue) => ({
      path: pointer(issue.path as PropertyKey[]),
      message: issue.message,
    })),
  };
}
