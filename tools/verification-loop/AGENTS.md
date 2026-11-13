# Development rules — verification-loop tools

The goal of this folder is phase tools that read like their `PSEUDO.md`: boring, direct, one import away from everything shared, and testable offline in milliseconds. The spec owns the code — a tool that drifts from its `PSEUDO.md` is a defect, found in review, not patched silently.

How to read this file: each bullet is a rule in bold, followed by the reason. When a rule and a situation disagree, the phase's `PSEUDO.md` invariants decide.

## Code shape

**Wanted:** open a tool, read the complete verification flow top to bottom — load, check, decide, report — without jumping files to follow logic.

**Not wanted:** business decisions buried in a shared module, mock plumbing in the main flow, or a verdict assembled across five files.

- **One tool = one file = one phase instrument.** `criteria-lint.ts`, `skill-lint.ts`, `paired-baseline.ts`. The filename names the instrument; the header comment names its `PSEUDO.md` section and paper license.
- **Everything here is TypeScript, run directly.** Node strips types natively, so there is no build step and no emitted JavaScript. `tsc` runs with `--noEmit` as a check, never as a compiler. Syntax stays erasable: no enums, no parameter properties, no namespaces.
- **One shared import maximum.** `import { jev, assertCanVote, assembleState, verdict } from "../shared/index.ts"` — plus Node builtins. No second internal import, no transitive tool-to-tool imports. If two tools need the same helper, it moves _down_ into `shared/`, never sideways.
- **Everything shared lives in `shared/`, never beside the phases.** Every side effect has its own file there, named for the boundary it crosses: `jev.ts` for the judge, `omp.ts` for model execution, `json.ts` for validated reads and writes, `metrics.ts` for records, `contracts.ts` for the shapes. `index.ts` re-exports them and is the only import surface.
- **`shared/` holds mechanics, never decisions.** Transport, auth, budget partition, retry/backoff, conclusion classification, model resolution, validated JSON I/O, report writing, `assertCanVote`, verdict shaping. It must never contain: smell definitions, criteria strings, thresholds, severity rules, or phase invariants — those live in the tool that owns them.
- **Each `shared/` file stays small and single-purpose.** A file growing past ~200 lines, or a helper that fits no existing boundary, is a signal that a decision leaked down — move it back up rather than adding a section.
- **Static checks are plain predicates.** A smell check is a function from (frontmatter, body) to finding. No rule engine, no DSL, no registry — an array of `{name, check}` is the whole mechanism.
- **Separate observation, decision, and report.** Read the object and collect facts; compute findings from facts; shape the verdict last. No finding mutates anything; report-only is structural, not just a convention.
- **Verdicts are machine-readable, always.** `{verdict, findings[], evidence[], unknown[]}` with stable finding codes (`RULE_CONFLICT`, `SCENARIO_ANSWER_LEAK`, `P-04`). Prose is presentation; codes are the contract. Unknown is a legal value and is listed, never dropped.
- **Errors are codes, not strings to parse.** `INSTRUMENT_NOT_VALIDATED`, `STATE_OVERFLOW`, `CONTRACT_INVALID` — thrown or returned as data, never buried in message text.
- **No classes.** Plain functions and objects. No factories, plugins, event buses, middleware, or config systems — the constitution is enforced by calls, not by machinery.
- **Boring first, then refactor for visibility.** Write the direct version until the test is green; then pull repeated ceremony (auth headers, question batching, result shaping) into `shared/` — one level deep, no deeper. The refactor's only goal is that the main flow reads shorter than before.

## Contracts

**Wanted:** one declaration per persisted shape, giving both the runtime check and the static type, so a contract cannot drift from the code that reads it.

**Not wanted:** a hand-rolled validator subset, a type declared beside a schema that says something else, or two live versions of the same contract.

- **Zod is the only contract language.** `contracts.ts` declares every persisted or ingested JSON shape; `z.infer` produces the type. A shape with a TypeScript interface and no schema is not a contract.
- **One live version per contract, always.** No `@1`/`@2` pairs. Changing a shape migrates every producer, consumer, and stored artifact in the same change; a stored artifact nobody migrates is deleted, not kept as a second dialect.
- **Validation happens at the boundary, not in the middle.** `readValidatedJson` before a runner consumes JSON, `writeValidatedJson` before it persists JSON. An invalid contract stops the command before any network or model call, and nothing partial is written.
- **Nested shapes are validated by composition.** A run embeds attempts and failures as their own schemas, so an empty object cannot pass inside a valid envelope.
- **A contract violation is `CONTRACT_INVALID` with the failing paths.** It is never reported as a criterion failure and never enters a quality denominator.

## Jev and remote calls

**Wanted:** every remote call is one shared function away, mocked in tests, and never the reason a unit test is slow.

**Not wanted:** a tool that hits the network in unit tests, per-tool auth code, or a model alias instead of a stamp in any output.

- **All Jev calls go through `shared.jev()`.** It owns: endpoint, auth, the 32k budget partition (measured, overflow = `STATE_OVERFLOW` error), question batching/fan-out, retry with backoff, and the response shape. Tools compose questions; shared does transport.
- **All OMP calls go through `shared.ompRun()`.** It owns: spawning omp with extensions disabled and openrouter off, timeouts, stdout capture. Tools pass prompts and parse structured replies.
- **Every call site stamps the model.** Version stamp, never alias — the drift case is the standing reason. The stamp lands in the verdict's `meta`.
- **`assertCanVote` is the first call of every instrument's main function.** A tool that can reach Jev without phase 0 validation is a build error, enforced by the shared gate, not by reviewer attention.
- **Unit tests never touch the network.** The Jev and OMP clients are injected separately: an instrument accepts `deps: JevDeps` (`fetch` among its fields) and the loop accepts `EvaluateDeps` (`runner`, `judge` and `now` among its fields), with real defaults from shared. Tests pass the fakes from `shared/testing.ts`, which return canned responses. That is the whole mocking mechanism, no mock framework.

## Tests

**Wanted:** `bun test` in this folder runs in seconds, offline, and fails when an instrument's logic breaks.

**Not wanted:** tests that assert the transport layer, fixtures reaching real endpoints, or a large fake system.

- **One test file per tool.** `criteria-lint.test.ts` next to `criteria-lint.ts`. Runs under `bun test` (and still under `node --test`); zero network; no credentials; no machine paths.
- **Inject fakes at the semantic boundary.** `fakeFetch` answers with `okJson({...})`, shaped like the real endpoint; the test asserts the _instrument's decision logic_ — which findings fire, what the verdict is — not which HTTP body was sent.
- **Pure logic is tested without any fake.** Static smell predicates, severity composition, verdict shaping, budget math: pass objects in, assert objects out. Most of each tool's logic should live here.
- **Every invariant in `PSEUDO.md` has a test that names it.** "Universalization findings cite two locations" is one test; "UNKNOWN survives to output" is another. The test name quotes the invariant.
- **Mirror/position tests are mandatory where the spec demands them.** Phase 3/4 instruments ship the fragment-sensitivity and order-swap tests as part of the suite, mocked like everything else.
- **A planted-defect test is the minimum bar for any detector.** For each finding code the tool can emit: one input that triggers it, one clean input that must not. A finding code with no flipping test is deleted, not left dormant (constitution #2).

## Docs and naming

**Wanted:** `PSEUDO.md` and the tool stay one read apart; names say what the thing is for.

**Not wanted:** a code comment restating the spec, a helper named for its mechanism, or a second place where an invariant lives.

- **The header comment of a tool is a pointer, not a copy.** `// Phase 2 — semantic-smell fan-out. Spec: 02-skill-lint/PSEUDO.md stage B. License: SKILL.md smells study (arXiv:2607.01456).` The spec owns the details; the code owns the implementation.
- **No invariant is written twice.** It lives in `PSEUDO.md`; the test enforces it; the code implements it. A comment restating it is deleted in review.
- **Names come from the docs' vocabulary.** Findings use the smell and instrument names the suite already uses (`context_bloat`, `activation_adequacy`, `rationalization_loophole`). A new concept gets a name only when it has a job no existing name covers.
- **Findings map 1:1 to doc sections.** Every emitted finding code appears in the tool's `PSEUDO.md`; a code not in the spec is a spec gap — fix the spec first, then the code.

## Delivery

**Wanted:** a phase tool that runs offline green, states what it validated against, and never claims more than its evidence class.

**Not wanted:** an instrument reporting findings before `assertCanVote`, an effectiveness claim without a paired delta, or a partial run reported as a verdict.

- **`vp fmt`, `vp lint`, and `tsc --noEmit` run on this folder every time a feature here is finished.** Zero warnings and zero type errors is the bar; a warning is fixed, never suppressed.
- **Every instrument invocation lands as a metric record** (`shared.recordRun`): date, latency, Jev call count, approx cost, verdict, findings, input SHAs, and the full inputs stored once by content hash under `metrics/inputs/`. Reports are derived aggregation over these files -- a number that is not in a record does not exist. A future phase tool reports through the same record shape, never by printing a bare number.
- **Every command reports before it exits.** It writes a validated result document and the Markdown derived from it, and names unexpected failures and retry attempts separately from criterion outcomes.

- **Evidence matches the claim.** A unit test proves the rule; the paired baseline (phase 6) proves impact; nothing else proves anything.
- **Unknown is honest.** An instrument that could not decide says `unknown` with the reason — never a confident default.
- **A correction becomes a rule here.** Apply it to sibling tools and record it in this file.
- **The suite gate is `bun test tools/verification-loop/`** — hermetic, fast, no keys. Anything needing real endpoints is a separate explicit script, never part of this gate.
