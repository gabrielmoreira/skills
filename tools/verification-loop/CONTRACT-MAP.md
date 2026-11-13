# Contract map: what the old scripts produce, and what replaces them

**Status: cutover applied 2026-10-02.** The root scripts in the tables below are deleted. Everything down to "What the map says" records the state before the cutover and is kept as the record of what replaced each script. The current state starts at "Task 7 cutover disposition".

**Purpose.** Turn "abandon the pile of scripts" from a refactor into a checklist.
Each script is classified by the contract it produces and consumes. A script whose
contracts both exist can be reimplemented as an instrument or retired; a script with
no identifiable contract needs a contract written before anything can replace it.

**Contracts today:** the Zod schemas in `shared/contracts.ts` (one live version each).
Everything below is measured against them.

**Status vocabulary.**

- `covered` - an instrument in this layer already asks the same question; the script
  is a retirement candidate once the instrument is validated, not before.
- `portable` - contracts exist, the logic does not; reimplementing is mechanical.
- `needs-contract` - the input or output has no contract yet; naming it is the
  blocking step.
- `keep` - runs a real endpoint, a mutation, or a session archive; not replaceable
  by a static instrument, and not meant to be.

## Static text quality (1 script; 6 retired 2026-10-01, recoverable in git)

| Script            | Consumes | Produces | Phase        | Status                                                    |
| ----------------- | -------- | -------- | ------------ | --------------------------------------------------------- |
| `readability.mjs` | skill md | stdout   | 2 skill-lint | `covered` - size and shape predicates are the static tier |

## Scenario and eval quality (3 scripts; 3 retired 2026-10-01)

| Script                    | Consumes            | Produces | Phase | Status                                                                       |
| ------------------------- | ------------------- | -------- | ----- | ---------------------------------------------------------------------------- |
| `scenario-confidence.mjs` | scenarios, skill md | stdout   | 4     | `portable`                                                                   |
| `scenario-provenance.mjs` | scenarios           | stdout   | 4     | `portable`                                                                   |
| `check-fixture-types.mjs` | fixtures            | stdout   | 4     | `needs-contract` - fixtures have no schema; `vloop/fixture@1` is the blocker |

## Routing (3 scripts; 2 retired 2026-10-01)

| Script                     | Consumes            | Produces | Phase | Status                                                                                   |
| -------------------------- | ------------------- | -------- | ----- | ---------------------------------------------------------------------------------------- |
| `check-routing-parity.mjs` | skill md, index     | stdout   | 2     | `needs-contract` - the router index has no schema; `vloop/router-index@1` is the blocker |
| `route-baseline.mjs`       | scenarios, skill md | stdout   | 2/6   | `portable`                                                                               |
| `split-activation.mjs`     | scenarios           | files    | -     | `keep` - authoring utility, not a measurement                                            |

## Runs, judging, cost (5 scripts; 2 retired 2026-10-01)

| Script                            | Consumes                 | Produces | Phase | Status                                                                                            |
| --------------------------------- | ------------------------ | -------- | ----- | ------------------------------------------------------------------------------------------------- |
| `run-activation.mjs` (1446 lines) | scenarios, skill md      | run JSON | 6     | `keep` - the only thing that executes real agents                                                 |
| `judge.mjs`                       | scenarios, run JSON, Jev | JSON     | 5/6   | `covered` in part - result-judging owns the verdict half; the transcript half needs `vloop/run@1` |
| `outcome-check.mjs`               | run logs                 | writes   | 6     | `needs-contract`                                                                                  |
| `omp-eval-profile.mjs`            | run logs                 | JSON     | 6     | `keep` - harness profiling                                                                        |
| `model-cost.mjs`                  | pricing table            | stdout   | -     | `portable` - `metric-record@1.approxCostUsd` already carries the number                           |

## Aggregate and mutation (4 scripts, ~1.9k lines)

| Script                          | Consumes                    | Produces  | Phase | Status                                                                                                            |
| ------------------------------- | --------------------------- | --------- | ----- | ----------------------------------------------------------------------------------------------------------------- |
| `verify-skill.mjs` (1030 lines) | skill md, scenarios         | stdout    | 2     | `covered` in shape - the largest overlap with skill-lint; retiring it is the payoff, and the riskiest single move |
| `mutate-skill.mjs` (457 lines)  | skill md, scenarios         | writes    | 6     | `keep` - mutation testing has no static substitute                                                                |
| `check-yaml-parity.mjs`         | yaml                        | JSON      | 2     | `portable`                                                                                                        |
| `check-all.mjs`                 | orchestrates 9 of the above | exit code | -     | `keep` until its children are retired; then it becomes the report CLI                                             |

## What the map says

- **Three scripts still need a contract** (`needs-contract` rows). `vloop/run` now
  exists in `shared/contracts.ts`; `vloop/fixture` and `vloop/router-index` do not,
  and nothing in those clusters can be replaced before its contract is named.
- **`portable` is the cheap half**: 5 scripts, all static, all consuming contracts
  that already exist. They are single-decision checks that belong in the static tier.
- **`keep` is not failure**: 5 scripts run real agents, mutate files, or orchestrate
  the rest. A static instrument cannot replace an endpoint.
- **`verify-skill.mjs` is the prize and the risk**: 1030 lines against a skill-lint
  that currently asks 6 semantic questions. Retiring it needs a paired comparison
  showing the instrument catches what it catches, not an assertion that it does.

**Order that follows from this:** `vloop/run` is named, so fold the 5 `portable`
scripts into
the static tier as predicates. Retire `verify-skill.mjs` last, behind evidence.

## Task 7 cutover disposition (2026-10-02)

The inventory above records the pre-cutover state and is not a current implementation map. Current schemas and ports are checked in `shared/contracts.ts`, `06-loop/paired-baseline.ts`, `05-result-judging/result-judging.ts`, and `shared/omp.ts`. In particular, `vloop/fixture` and `vloop/router-index` exist. Their rejection/acceptance boundaries are pinned in `shared/contracts.test.ts`.

**Root-tool retirement status: applied 2026-10-02.** A first cutover deleted these files before Task 7 Step 6 passed; they were restored, the gate was then met (legacy `verify-skill.mjs` C-00..C-18: vloop 19/19 detector-equivalent, `.local/verification-loop/task7-step6-paired.v3.md`; legacy `check-all.mjs` mutation battery: vloop 13/13, `.local/verification-loop/task7-checkall-mutations.md`), and the 23 root paths were deleted with an exact backup in `.local/verification-loop/root-tools-backup-20261002T191729/` (tar plus patch against `HEAD`, covering the uncommitted edits). "Retired" below means removed with that reason; "absorbed" means a vloop phase owns it.

The remaining root entries and dispositions:

| Root entry                 | Disposition      | Reason / replacement                                                                                                                                                                                                                                                                                                                                   |
| -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `run-activation.mjs`       | absorbed         | Phase 6 `evaluate`/`compare` and paired-baseline own execution and artifacts.                                                                                                                                                                                                                                                                          |
| `omp-eval-profile.mjs`     | absorbed         | Shared OMP profile builder owns isolated execution profiles.                                                                                                                                                                                                                                                                                           |
| `judge.mjs`                | absorbed in part | Phase 5 owns Jev-only verdicts. The calibration-controls helper is not shipped in the base; its module-boundary correction and validation remain prerequisites for using calibration results. Chat escalation and legacy transcript `--replay` are retired: their separate chat backend and old output format are outside the Jev-only run@2 contract. |
| `behavioral-round.sh`      | retired          | Shell orchestration depended on legacy runners, environment-specific secret import, and old stream output. Run an explicit `vloop compare` then `vloop judge` against its supported run@2 result instead; no secret-importing wrapper is retained.                                                                                                     |
| `mutate-skill.mjs`         | retired          | Writes deliberately planted mutations into skill trees. The public vloop contract is report-only except explicit standardize `--write`; there is no safe mutation command.                                                                                                                                                                             |
| `verify-skill.mjs`         | retired          | Phase 2/4 ports reproduce 19/19 named planted detectors (C-00..C-18) in v3. This is planted-case parity, not full-subclause proof.                                                                                                                                                                                                                     |
| `check-all.mjs`            | retired          | Its 13-mutation battery is detected 13/13 by vloop lint and verify. Only 6/13 reject by verify exit status; seven remain report-only flaws.                                                                                                                                                                                                            |
| `check-fixture-types.mjs`  | retired          | It invoked repository-wide `tsc` over discovered fixture paths and detected TypeScript runtime syntax issues. The fixture schema validates metadata, not compiler behavior; this compiler-specific gate has no vloop contract or callsite and is intentionally dropped.                                                                                |
| `check-routing-parity.mjs` | retired          | It compared three human-authored indexes and exceptions. `RouterIndex` validates one data shape but phase 2/6 do not discover or compare those documents; parity behavior is intentionally dropped, not claimed absorbed.                                                                                                                              |
| `model-cost.mjs`           | retired          | Pricing-table lookup was not a runtime contract. Metric records retain optional estimated cost when supplied; historical per-model price lookup/unknown-model reporting is not reproduced.                                                                                                                                                             |
| `scenario-provenance.mjs`  | retired          | Provenance completeness/source classification has no phase-4 contract; scenario static checks validate manifests but do not recreate this report.                                                                                                                                                                                                      |
| `scenario-confidence.mjs`  | retired          | Its confidence proxy is not a justified quality verdict and has no equivalent contract in phase 4.                                                                                                                                                                                                                                                     |
| `split-activation.mjs`     | retired          | Legacy file materializer was coupled to run-activation's obsolete arms. Eval manifests now declare development/confirmation partitions directly.                                                                                                                                                                                                       |
| `outcome-check.mjs`        | retired          | Legacy mutation outcome artifacts have no supported run@2 contract; phase 6 verifier evidence is not the same artifact and no equivalence is claimed.                                                                                                                                                                                                  |
| `route-baseline.mjs`       | retired          | Lexical no-skill routing baseline is not produced by vloop evaluate/compare. It is not replaced by absolute run quality.                                                                                                                                                                                                                               |
| `readability.mjs`          | retired          | Prose/bullet/clause-density proxy metrics and thresholds are not phase-2 findings. Current phase 2 owns only licensed predicates; no proxy parity is claimed.                                                                                                                                                                                          |
| `check-yaml-parity.mjs`    | retired          | Cross-parser comparison is not part of the phase-2 contract; parsed frontmatter checks are not a parity test.                                                                                                                                                                                                                                          |

The root tools, their tests, `tools/README.md`, and `judge.calibration.json` were deleted on 2026-10-02 after the gate above; restore from the backup if needed. The separate `skills/typescript-skills/evals/` harness remains in place.

### --replay retirement

`behavioral-round.sh` was the only `--replay` caller. The phase 5 judge consumes validated `run@2`, whose samples already hold final answer references, verifier evidence, completion, and attempts; it does not parse the legacy run-activation transcript directory. That boundary is deliberate: no adapter pretends the two persisted formats match. The old chat grader/escalation and transcript-only replay path are retired; re-run supported current scenarios through `vloop evaluate`/`compare`, then use `vloop judge` on the resulting run.

### Coverage boundary

The port used the root `verify-skill.mjs`, before its deletion, as an offline migration oracle. The v3 matrix records **19/19 detector-equivalent** findings in both actual lint and verify commands; v2's 10 equivalents plus nine retirements is historical. This is nineteen specific planted cases, not complete legacy-subclause parity.

The actual `check-all` battery for the copied `authoring-verifiable-skills` has **13/13 mutation-specific detections** in both lint and verify, after the C-06 vendor and C-13 missing-name ports. The original clean real-skill control is clean in both commands. Only 6/13 plants reject via verify's exit status; seven existing report-only flaws still exit zero, so this is detector preservation on these thirteen plants, not exit-status equivalence. Evidence: `.local/verification-loop/task7-checkall-mutations.md`.

### Per-C-check disposition (2026-10-02)

| Check | Disposition                                                       | Phase license / exact coverage boundary                                                                                                                                                                                                                                                                                                                                                                                         |
| ----- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C-00  | ported                                                            | Phase 2 Stage A input integrity: `MISSING_SKILL_ENTRY` names an absent installed entry, rather than unrelated bundle `CONTRACT_INVALID`. Internal INDEX-only units remain outside the installed-entry contract.                                                                                                                                                                                                                 |
| C-01  | ported                                                            | Phase 2 collection C-01: `RULE_METADATA_INVALID` retains required nonempty owner/id/canonical/severity/references and dotted filename/owner identity relationships. Report-only authoring-convention flaw, not semantic verifiability proof.                                                                                                                                                                                    |
| C-02  | ported                                                            | Phase 2 collection C-02: `RULE_BLOCKS_INVALID` retains literal Decision/Use when/Do/Avoid/Verify order and Exceptions/Example-prefix placement. Report-only structural convention; differently structured validation can still be valid.                                                                                                                                                                                        |
| C-03  | ported; exact-once clause retired                                 | Phase 2 MissingDecisionTree and retrieval boundary license `UNROUTED_RULE` for a rule unreachable from entry gate/prose. Multiple legitimate routes are allowed; an exclusive-row duplication ban has no license.                                                                                                                                                                                                               |
| C-04  | ported                                                            | Phase 2 Stage A input/retrieval integrity: `UNRESOLVED_RULE_REFERENCE` checks local and observed collection pointers; unresolved foreign references are not inferred when the collection is unavailable.                                                                                                                                                                                                                        |
| C-05  | ported                                                            | Phase 2 collection C-05: `UNRECIPROCATED_DEMARCATION` retains bidirectional unqualified local Decision-block references, excluding self/foreign pointers. Report-only discoverability convention, not semantic collision judgment.                                                                                                                                                                                              |
| C-06  | ported measured rule/vendor plant; broader clauses not preserved  | Phase 2 collection C-06 `RULE_VENDOR_COUPLING` retains the legacy company/product and CI-vendor names, company identifier boundaries, CI substring matching, and frontmatter/paired-backtick exemptions in rule prose at rejecting defect severity. Existing BP covers its Windows-path plant. Entry/auxiliary blacklist scans, package-manager/URL/handle/suffix checks and broader path subclauses are not claimed preserved. |
| C-07  | ported upper budgets; floors retired                              | Phase 2 Stage A LSB licenses entry/rule prose and total-read ceilings, retaining 160/70 lines and 450/600 words (authoring 520/690). Minimum 24 lines and minimum 2-4 gate rows are shape proxies, not read-load bounds.                                                                                                                                                                                                        |
| C-08  | ported                                                            | Phase 2 Stage A Markdown input integrity: `UNBALANCED_FENCE`; proper Markdown delimiters, including tildes, not a count of every inline triple-backtick substring.                                                                                                                                                                                                                                                              |
| C-09  | ported                                                            | Phase 2 collection C-09: `HEDGED_GUIDANCE` retains all eight case-insensitive hedge regexes on entry/rules outside paired triple-backtick spans, including quoted discussion/metadata; auxiliary Markdown excluded. Lexical proxy at flaw severity, distinct from RationalizationLoophole.                                                                                                                                      |
| C-10  | ported                                                            | Phase 2 collection C-10: `RULE_STATUS_CLAIM` retains case-sensitive whole-word PASS anywhere in a rule, including examples. Report-only lexical proxy for entry-owned overall status; ordinary test-status discussion can trigger it.                                                                                                                                                                                           |
| C-11  | ported coverage; old optional fields retired                      | Phase 4 C2 rule/failure-mode distribution: `RULE_WITHOUT_POSITIVE_SCENARIO` accepts current rule targets and explicit legacy rule declarations, excludes negative activation cases. Current scenario contracts own required ids/tasks; legacy prompt/nearMiss syntax is not mandatory.                                                                                                                                          |
| C-12  | ported                                                            | Phase 2 declared-frontmatter input integrity: `INVALID_FRONTMATTER`, including auxiliary top-level Markdown. Supported syntax is explicit; cross-parser YAML parity remains distinct.                                                                                                                                                                                                                                           |
| C-13  | ported required name/description; description floor not preserved | Phase 2 input integrity `MISSING_NAME`, `NAME_MISMATCH`, and `MISSING_DESCRIPTION` retain required installed-entry routing identity and description at defect severity, including an absent or empty name. Internal INDEX-only units are outside the installed-entry contract; the legacy 40-character description floor is not preserved.                                                                                      |
| C-14  | ported mechanical leakage                                         | Phase 4 C4 independent confirmation: `SCENARIO_ANSWER_LEAK` scans task and prompt for explicit rule paths/routing-answer names and dictated remedy/diagnosis. Legacy global `evals/outcomes` discovery is outside the manifest-only input contract; semantic paraphrase leakage is not certified statically.                                                                                                                    |
| C-15  | ported                                                            | Phase 2 collection C-15: `MISSING_DEFAULT_STANCE` retains the literal bold Default stance label/qualifier check when the entry table routes rules or INDEX. Report-only label proxy, not instruction-quality certification.                                                                                                                                                                                                     |
| C-16  | ported                                                            | Phase 4 collection C-16: `SCENARIO_GATE_OVERLAP` retains expectedAll>=2, string prompt, owner-observed reference existence, legacy gate terms/stop words and strict >40% overlap with >=2 terms. Flaw severity; absent foreign owners skipped, manifest-only discovery, lexical overlap is not leakage proof.                                                                                                                   |
| C-17  | ported                                                            | Phase 4 collection C-17: `SCENARIO_PROMPT_PROXY` retains narrative-opening/45-or-160-word/absent-fixture conjunction and derived-source constraint/sourceNote requirements. Caller observes evals/fixtures/id; string prompt only, manifest-only discovery. Flaw severity; proxy is not realism/provenance proof.                                                                                                               |
| C-18  | ported                                                            | Phase 2 collection C-18: `GATE_ROW_TOO_DENSE` retains >8 semicolon/em-dash-separated alternatives in rule/INDEX/numbered-section gate rows. Flaw severity; density is not activation failure proof and missing literal tokens alone do not fire.                                                                                                                                                                                |

The original brief's named unmatched ranges totaled 16, not 17; C-00 was the omitted seventeenth and remains ported. All nine additional detectors have observed failing planted assertions before implementation and passing planted/control runs. V3 and the detailed port report live under ignored `.local/verification-loop/`.
