/**
 * The one import surface for every phase tool.
 *
 * Spec: AGENTS.md ("Code shape"). A tool imports from here and from Node
 * builtins, nothing else. Each boundary keeps its own file; this re-exports
 * them so the rule "one shared import maximum" survives the split.
 */
export {
  CONTRACTS,
  CONTRACT_IDS,
  OmpTraceEvent,
  parseContract,
  normalizeCriterion,
  type Criterion,
  type VerifierExecution,
  type VerifierControlObservation,
  type Attempt,
  type Comparison,
  type Contract,
  type ContractId,
  type ContractIssue,
  type EvalManifest,
  type Failure,
  type Fixture,
  type MetricRecord,
  type ModelPreflight,
  type Optimization,
  type Report,
  type RouterIndex,
  type Run,
  type Sample,
  type SampleQuality,
  type Scenario,
  type ScenarioData,
  type Verdict,
} from "./contracts.ts";
export { listGitRef, materializeGitRef, readGitRef, type GitDeps } from "./git.ts";
export {
  ContractError,
  readText,
  readValidatedJson,
  validated,
  writeValidatedJson,
} from "./json.ts";
export {
  assembleState,
  checkBudget,
  jev,
  judgeIdentity,
  type JudgeIdentity,
  measureState,
  stateSize,
  STATE_CHAR_BUDGET,
  type JevAnswer,
  type JevDeps,
  type JevQuestion,
  type StateBudget,
} from "./jev.ts";
export {
  loadMetrics,
  recordRun,
  sha256,
  type MetricDraft,
  type MetricInput,
  type MetricLoad,
} from "./metrics.ts";
export {
  aggregateMetrics,
  renderMetricsReport,
  renderResult,
  writeRunReport,
  type MetricsAggregate,
  type WriteReportOptions,
  type WrittenReport,
} from "./report.ts";
export {
  buildOmpProfile,
  conclusionState,
  ompRun,
  ompVersion,
  preflightOmpModel,
  removeDir,
  removeOmpProfile,
  resolveOmpModel,
  DEFAULT_MODEL,
  scratchDir,
  type CompletionStatus,
  type Conclusion,
  type DiscoveredModel,
  type ModelDeps,
  type PreflightDeps,
  type Profile,
  type ProfileOptions,
  type RunOptions,
  type RunResult,
} from "./omp.ts";
export { INSTRUMENTS, type Instrument, type InstrumentStatus } from "./registry.ts";
export {
  RETRY_BUDGET,
  unexpected,
  withRetry,
  type FailureKind,
  type RetryOptions,
  type RetryResult,
  type Unexpected,
} from "./retry.ts";
export { selectTargets, type SelectOptions, type Target } from "./targets.ts";
export {
  assertCanVote,
  judgeIsDecisive,
  verdict,
  type Finding,
  type VerdictOptions,
} from "./verdict.ts";
export { resolveInside } from "./paths.ts";
export { executeVerifierOverlay } from "./verifier.ts";
