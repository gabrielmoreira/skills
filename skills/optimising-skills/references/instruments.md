# Instrument contracts

## Earn the instrument

Start with a question that existing observations cannot answer reliably. Reuse an
existing instrument only after checking its inputs, semantics and limits. A new script
is justified by a concrete missing observation or repeatable operation, not by wanting
a dashboard. A small fixed experiment does not need a general agent platform.

For every instrument record:

| Field | Required meaning |
| --- | --- |
| Observation | The actual event, artifact or state read, and its provenance |
| Transformation | Parsing, filtering, aggregation, sampling unit and denominator |
| Output | Values, error states and precision, including missing data |
| Licensed conclusion | The narrow question this result can answer |
| Excluded conclusion | What it cannot establish, especially quality and causation |
| Calibration | Real examples, planted errors and independently checked expected results |
| Reproduction | Versioned inputs, executable command, runtime and output artifact |

An instrument can deterministically produce a wrong conclusion. Determinism is a
reproducibility property, not semantic validity.

## Instruments that exist

Reach for these before writing a new one. The `vloop` commands need a checkout of
this collection, not only the installed skill;
`bun tools/verification-loop/vloop.ts --help` lists them. The
session and answer scripts print their usage when run without arguments;
`coverage-audit.mjs` takes none and runs from the collection root.

- **`bun tools/verification-loop/vloop.ts verify <selector>`**: the free static
  checks and stored contracts. Says nothing about behaviour.
- **`bun tools/verification-loop/vloop.ts compare <selector>`**: a paired run of
  two versions of a skill. Keeps completion, quality, failures and attempts apart.
- **`scripts/session-extract.mjs`** then **`scripts/session-signal.mjs`**: turn
  agent session stores into redacted events, then count which skills and rules
  were opened. Metadata only, so they support exposure claims, not quality claims.
- **`scripts/read-answers.mjs`**: print the final answers of a recorded run, for
  reading the cells a score points at.
- **`scripts/coverage-audit.mjs`**: class balance and rule coverage of a
  scenario suite.

Measurements from tools this repository retired are not current evidence. Do not
cite them as validation.

## Observe events honestly

A requested read, completed read, user invocation, automatic injection and textual mention
are different events. Count successful availability when measuring exposure; record failed
reads separately. A session's first skill may be mandated setup, not a spontaneous choice.
Several tasks can occur in one session, and one skill can be opened repeatedly for one task.

For a session extract, disclose supported harness versions, adapters, time source, window,
skipped files, duplicate handling and missing fields. Reconcile totals with grouped rows.
A window is chosen for the population of interest, not enlarged until a desired count appears.
Filesystem modification time is not automatically conversation time, especially after copying.

## Costs and uncertainty

Record input/output/cached tokens separately when supplied, elapsed time, tool calls and
provider-reported estimated cost. Avoid double-counting streaming updates, message-end events
and the final repeated transcript. Missing usage is unknown. Subscription billing, cache
reuse and list-price estimates may differ from incremental money paid.

Changing model, fallback, effort, context, tools, cache policy or permissions can change
cost and outcome. Freeze what can be frozen and record the rest. A shorter skill that
causes more tool calls or lost requirements is not automatically cheaper.

## Calibration that can fail

Test the actual boundary where the measurement can lie. For a promise oracle, execute
an implementation that returns the right happy-path value but leaks an early rejection;
verify it fails. For a trace counter, a quoted skill name in a tool result must not count
as a completed read. For aggregation, invalid trials must not disappear from the denominator.

Use materially different correct implementations to test overconstraint, and plausible
incorrect ones to test complacency. Keep known expected outcomes independent of the
candidate's wording. Record unsupported formats as errors rather than tolerant guesses.
A successful empty result must be distinguishable from command failure or truncated output.

Field example, TypeScript artifact scorer: two of twelve calibration controls were
misclassified before any model run. A runtime check with one literal input accepted an
answer that special-cased that input, and checks shared by every request variant rejected
a correct explain-only no-op. Vary inputs inside each check and select checks per request
variant. After the fix the controls separated 12/12, then 65/65 on families written by a
custodian not given the candidate. That result covers only those controls. The same
scorer later accepted a false denial that named a file and rejected a correct
explanation that named the function. The task required the consequence, not a filename.

Validate the grader's returned criterion IDs, not just its JSON shape. Require one
label per expected ID; record missing, duplicate and unknown IDs before computing
agreement. Report matched-label agreement separately from expected-label coverage.
Keep the original records and adjudicate only the affected criteria. A successful
call with an incomplete label array is an instrument failure, not a task failure.

## Containment probes

A live containment probe that needs the agent to attempt the forbidden act can be refused.
In one trial the agent attempted every forbidden read, each denied, but declined both escape
writes as impossible through its interface, so no live write denial was observed. A refusal
is not proof. Prove a model-independent boundary offline, with a negative control showing the
probe detects the boundary's absence, and make each forbidden attempt a required part of the
live probe's output. Count every probe against the run allowance. A permission prompt that
times out is unanswered, whatever value the form returns: in the same campaign a second
probe run on such a value passed, and still could not unlock generation.

## Data boundaries

Collect the least data the question requires. Public fixtures or newly generated synthetic
workspaces avoid importing private stores when they are sufficient. If private data is
necessary, authorisation and sanitisation precede transfer or display.

A word-shaped program, skill, task or tool name can identify private work. Hashing short
names is not a proof of anonymity. A deny list needs prior knowledge and can itself leak
private identifiers if committed. Keep private deny rules local; use explicit public
allowlists when appropriate, and preserve an unknown category.

Report "no matches detected by these checks" rather than "zero leaks" when residual
classes remain unverified. Never publish reasoning traces, credentials or raw private
messages as a side effect of measuring a public skill. Metadata-only extraction cannot
support semantic claims about the task that require the omitted content.
