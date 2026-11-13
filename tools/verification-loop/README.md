# Verification loop

One CLI, `vloop`, that checks a skill without spending anything and, when asked, measures whether a change to it helps.

## What to run, in the order you will need it

```bash
bun tools/verification-loop/vloop.ts verify skill:<name>   # free, seconds: static checks plus every stored contract
bun tools/verification-loop/vloop.ts verify all            # the same over the whole tree
bun tools/verification-loop/vloop.ts compare skill:<name> --scenario <id> --samples 4   # paid: HEAD against the working tree
```

- **`lint` and `verify` are the daily tools.** They call no model. A finding is a `flaw` to read; a `defect` fails the command.
- **`compare` and `evaluate` spend model calls.** Name the decision the run feeds and where it stops before starting one. Their quality figures come from a judge that has not passed pair validation, so `compare` prints them as not decisive: read the transcripts.
- **There is no automatic optimiser.** A revision is written by hand, registered with its prediction, and measured with `compare`. An earlier `optimize` command kept any positive delta and was removed before it ever ran.
- **The semantic batteries are built and not wired.** No `vloop` command calls them. `lintSkill`, `lintEval` and `judgeRun` have tests and run only when their phase file is executed directly. The pair-validation helpers `validatePairs` and `calibrateControls` have tests and no runner at all.

## How the folder is laid out

One folder per **phase**. A phase's `PSEUDO.md` names the invariants its code must enforce and the validation it must pass before its output may be trusted. The "Grounded in" column below cites design notes by their working names; those notes are not in this repository.

## Phase map (execution order)

| Phase | Folder                                           | Grounded in                                    | Object          | One line                                                                                    |
| ----- | ------------------------------------------------ | ---------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------- |
| 1     | [01-criteria-lint](01-criteria-lint/PSEUDO.md)   | jev-rules-design §A5 · 02-evals §1 (tests 4-5) | judge criteria  | Lint the linter: gate every question string before it may run.                              |
| 2     | [02-skill-lint](02-skill-lint/PSEUDO.md)         | 01-anatomy §2-5 · jev-rules-design §B          | SKILL.md        | Static smells (scripts) → semantic-smell fan-out → activation/verification/verifiability.   |
| 3     | [03-prompt-lint](03-prompt-lint/PSEUDO.md)       | jev-rules-design §A1-A4                        | prompts         | Constraint separation, prescription balance, universalization, closing contradiction.       |
| 4     | [04-eval-lint](04-eval-lint/PSEUDO.md)           | 02-evals (all) · jev-rules-design §C           | eval designs    | Paired baseline, island test, wording fragility, confirmation independence, cost.           |
| 5     | [05-result-judging](05-result-judging/PSEUDO.md) | jev-rules-design §D · 02-evals §2c             | agent runs      | Five-property profile, evidence license, success-redefinition guard, misattribution filter. |
| 6     | [06-loop](06-loop/PSEUDO.md)                     | 03-harness §1-2 · 04-field-notes #3            | the loop itself | Paired evaluations, model execution, and recorded completion/quality.                       |

## The constitution (binds every phase)

1. No instrument votes before validation on defect-vs-repair pairs it did not help author.
2. Every instrument can fail — if no realistic input flips its answer, delete it.
3. Judge in context: full object as state, never fragments.
4. Report-only: instruments propose; deterministic gates or humans decide.
5. Cheap tier first: `smol` for classification; frontier only when calibration demands.
6. One dimension per question; composite scores only with recorded weights.
7. A paper licenses the criteria's existence, never the verdict on local data.

## Public CLI (`vloop`)

`vloop.ts` is the one public executable:

```bash
bun tools/verification-loop/vloop.ts <command> [selectors...] [options]
```

### Commands

- `lint <selector>`: Offline static skill/eval checks plus criteria and prompt lint; this command does not call Jev.
- `verify <selector>`: `lint` plus manifest/scenario contract loading for the selected skill bundles.
- `standardize <selector> [--write]`: Propose eval-manifest changes from files on disk; report-only unless explicitly written.
- `evaluate <selector> [--model <m>] [--samples <n>] [--concurrency <n>] [--timeout <sec>]`: Run behavioral scenarios against targets. `--concurrency` runs up to n samples of one arm at once, never two samples of the same task; there is no filesystem sandbox, so samples of different tasks running together can still read each other's workspace.
- `judge <run>`: Judge concluded samples in a supported `run@2` artifact with Jev as sole semantic authority.
- `compare <selector> [--baseline-ref HEAD] [--candidate-ref worktree]`: Paired baseline before/after model run.
- `--preload off|skill|target` (`evaluate`, `compare`): what a skill arm starts with. `off` (default) only makes the skill discoverable, so a sample that never opens it measures activation, not the text. `skill` appends the arm's own `SKILL.md` to the system prompt before the task; `target` also appends the rule file the scenario targets. The no-skill arm is never handed text. Use `target` to measure content, `off` to measure activation; the run records the mode under `provenance.execution.preload`.
- Run cache (`evaluate`, `compare`, on by default): a concluded, uninterrupted agent run is stored in `.local/verification-loop/cache/` and reused when the same run is asked for again. The key is context + prompt + model + harness: the arm name and its skill file hashes, the prepared workspace files, the task prompt, the target, model, thinking, preload, timeout and concurrency, the harness identity, and the sample index (so n samples stay n independent generations, and two arms with identical skills never share an answer). Any change to one of these is a miss. Failures are never cached; a malformed or schema-invalid cache file is a miss and is rewritten, while a filesystem error such as `EACCES` stops the run. `--force` generates every sample and replaces the stored run. Each sample records `cache: { hit, key }` and the CLI prints how many samples were reused versus generated. Every run also records `provenance.execution`: concurrency, samples per arm, timeout, thinking, preload, and the harness identity (vloop source hash, `bun/<version>`, `omp --version`).
- `report [run|selector]`: Aggregate metric records and render run reports.

### Selectors

- `skill:<name>` — Single skill bundle (e.g. `skill:evidence-backed-review`)
- `rule:<path>` — Single rule in a skill (e.g. `rule:evidence-backed-review/rules/watch-it-fail.md`)
- `group:<name>` — Group of skills declared in eval manifests (e.g. `group:review`)
- `all` — All skills in repository

### Embedded Reporting & Schemas

Every command prints a summary to stdout and writes a schema-validated `result.json` and derived `report.md` under `.local/verification-loop/runs/<timestamp>-<command>/`.

### Maintenance CLI (`devkit`)

`bun tools/verification-loop/devkit.ts <contracts|validate|env|instruments|drift>` is separate from `vloop` and imported by nothing. Run `devkit.ts drift .local/verification-loop/runs` after changing a contract: it checks every stored JSON artifact against the current schemas. `env` is the one command that goes to the network: it sends one minimal question to the configured judge.

## Conventions

- One folder per phase; `PSEUDO.md` is the specification; implementation files land beside it and may never contradict it — a code/doc divergence is a phase-blocking defect, found by review, not fixed silently.
- Static/deterministic checks never spend model calls. Jev is reserved for the irreducibly semantic.
- Every phase exports a machine-readable verdict (`{verdict, findings[], evidence[]}`), never prose-only output.
