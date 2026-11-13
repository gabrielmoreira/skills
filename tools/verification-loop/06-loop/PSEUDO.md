# Phase 6 — The loop (paired baselines, replay, repair)

Grounded in: **03-harness §1-2 (the loop, SkillRevise pattern)** · **04-field-notes #3 (keyless recorded-session replay, model-visible ⟺ logged) and #7-8 (versioned traces, agent field reports)** · **02-evals §2b (the paired-behavior axes)**. Paper licenses: SkillsBench (paired evaluation foundation) · SkillRevise (execution-grounded revision; +25.6pp with cross-executor transfer).

Phase 6 is the only layer that executes agents and the only layer that may support an effectiveness claim. Its public interface is the `vloop` CLI; internal instruments remain direct modules.

## Inputs

- `skills/<skill>/evals/manifest.ts` (`vloop/eval-manifest`).
- The scenario files the manifest lists under `development` and `confirmation` (`vloop/scenario`).
- Referenced workspaces and deterministic verifiers.
- Exact OMP model selector or a provider shorthand that resolves to exactly one advertised model.
- Explicit sample count and timeout.

## Output

`vloop/run` sample records plus:

```
{
  completionDelta: {withSkill, withoutSkill, perTarget, perConfiguration},
  qualityDelta: {withSkill, withoutSkill, perTarget, perConfiguration},
  infrastructure: {baseline, candidate}, // sample counts, excluded from both deltas
  suspectedStalls: [{id, arm, target, startedAt, endedAt, lastProgressAt}], // counted as truncated
  replayDiff,
  repairProposals,
  retainedRevision
}
```

Completion and quality are never folded into one score.

## Model adapter and hermetic profile

```
resolveModel(selector):
    if selector contains "/": require exact OMP model selector
    else: query `omp models --json` for provider == selector
          require exactly one result; zero or many is an error

preflight(model, runProfile):
    optionally read provider baseUrl only from ~/.omp/agent/models.yml to name host
    run ompRun once through OMP's own provider and authentication path
        same pinned model and hermetic run profile
        thinking = off; prompt = "Reply with the single word: ready"
        maxTimeSec = 120; cwd = empty temporary directory
    concluded -> record {model, host|null, status: ready, readyMs, checkedAt}
    every other status -> MODEL_NOT_READY before any scenario sample
        preserve conclusion status, stopReason, and OMP errorMessage if present
        name host when available, otherwise model only
    no bypass, retries, direct HTTP probes, or repeated readiness checks

buildProfile(model):
    copy only provider discovery/auth state needed by OMP
    pin every executable role to the exact model
    temperature = 0
    modelFallback = false
    extensions/MCP/memories/update checks = off
    user/project context files = excluded through disabledExtensions
    every external skill source = off
    custom skill directories = arm snapshot, or [] for baseline-ref none
```

`splash-mac` therefore resolves to its current globally configured model without copying endpoint details into vloop. `qwen-pc/bonsai2-balanced-128k` remains selectable explicitly.

The models path and readiness runner are injectable. Vloop reads only the selected provider's baseUrl for optional host attribution; it never resolves credentials or executes config commands. OMP owns those mechanisms. Missing or unsupported host metadata yields `host: null`, never a readiness bypass: only a concluded OMP generation permits samples. One paired run probes once under its baseline hermetic profile and shares that readiness record with the candidate arm. Mid-run outages are handled by infrastructure sample flagging, not more probes. `evaluate --resolve-only` performs the same tiny generation under a hermetic profile without running a scenario sample or judge; its temporary workspace and owned profile are removed afterward.

## Stage A — Paired baseline

```
pairedBaseline(skill, targets, models) -> delta
    for model in models:
        preflight once before either arm executes
        for target in targets:
            for scenario in target.scenarios:
                without = run(samples, skills=none)
                with    = run(samples, skills=[target skill/rule])
                classify every sample -> concluded | truncated | lost | error
                record startedAt, endedAt, lastProgressAt (ISO arrival timestamps)
                flag explicit transport failures as infrastructure
                diagnose timeout/abort with >=50% final silence as suspectedStall
                keep suspected stalls truncated and in completion denominators
                judge only concluded, non-infrastructure answers (phase 5)

    infrastructure = flagged sample counts, separately per arm and target
    completionDelta = concluded/eligible requested, separately per arm
    qualityDelta    = eligible decided criteria met/decided criteria, separately per arm
```

Invariants:

- Arms use the same task, workspace, model stamp, thinking, timeout, verifier, and sample count.
- Context-file exclusion applies to both arms. A profile alone does not isolate foreign user instructions; `--no-rules` does not disable context-file discovery.
- Per-target results distinguish a skill-level effect from the rule that caused it.
- One model supports only a configuration-local screen. A general effectiveness claim requires transfer to a second executor/model.
- Averages always include range and per-configuration results.
- Token, wall-time, tool use, completion, and unknown counts are recorded beside quality.
- Infrastructure samples preserve their completion status and evidence but enter neither delta denominator. Empty eligible denominators yield `null`, not zero. Reports print `infrastructure interruptions: baseline N, candidate M (excluded)`; evaluate reports the single-arm count and reasons.
- Silence never establishes infrastructure failure. Suspected stalls remain counted as truncated; reports print `suspected stalls (counted as truncated): N` separately and list their start, end, and last-progress timestamps. Only explicit transport failures exclude samples; failed readiness refuses the run with zero samples.

Start with 3–5 tasks and at least four samples per arm for a directional screen. Confirmation tasks are disjoint from development tasks.

Evaluate and compare select the `development` partition by default. Held-out confirmation scenarios run only with explicit `--partition confirmation`; `--partition development` is the explicit default. Partition filtering precedes `--scenario`, so naming a held-out scenario cannot bypass quarantine. Unknown partition values are usage errors (exit 2); an empty filtered set refuses before readiness or samples. The selected partition is recorded on run and comparison documents and printed in CLI summaries and Markdown reports; old runs may omit it.

## Coverage

`vloop report --file <compare.run.json>` classifies each scenario of a no-skill vs with-skill run. It reads the run, not `compare.result.json`, because the comparison keeps only per-target totals. A sample passes only when it concluded and every criterion was decided met; truncated, lost, errored, nothing-decided, or partly-unknown samples count as not passed and are listed as undecided. Infrastructure interruptions leave the denominator.

- **discriminating**: without-skill fails at least half its samples, with-skill passes all but at most one, and with-skill passes more often.
- **saturated**: both arms pass every sample. **broken**: both arms pass none.
- **inverted**: with-skill passes less often. **noisy**: anything else, including a missing arm or nothing decided.

Per skill the report counts labels and lists the units with no discriminating scenario: every `rules/*.md` file plus each rule target, `rule:` tag and `section:` tag a run scenario names. A skill section without a `section:` tag cannot be seen. The label describes one run at its sample size; it is not a significance test.

## Stage B — Replay regression

```
replayDiff(recordedSessions, changedSkills) -> diff
    admit only formats whose model-visible events are fully logged
    re-run deterministic parsing/verifiers/Jev questions without regenerating samples
    same recording + same instrument stamp -> same deterministic observations
```

## Stage C — Trace-conditioned repair (not implemented)

```
repairCycle(skill, budget) -> retainedRevision
    diagnose from executions, not prose alone
    retrieve repair principles for evidenced failure classes
    generate candidates within recorded budget
    pairedBaseline(candidate, development tasks)
    confirm survivors on quarantined tasks and a second executor
```

No command implements this stage. The `optimize` command that stood here generated a revision from scenario criteria alone, kept any positive quality delta on the partition it selected on, and could write it back; it skipped the diagnosis, the guardrails and the confirmation this stage requires, so it was removed. A revision is written by hand and measured with `compare`.

## Stage D — Feedback

Paired deltas feed phase 2 severity; phase 5 integrity findings return as prompt/skill defects; validated field reports enter the trace pool.

## Public CLI

```
vloop lint <skill>
vloop evaluate <skill> --model <provider-or-selector> --samples <n> --timeout <seconds> [--partition development|confirmation]
vloop judge <run>
vloop compare <skill> --baseline-ref HEAD --candidate-ref worktree [--partition development|confirmation]
vloop report [--file <compare.run.json>]
```

The CLI validates contracts before spending calls and writes metric records for every invocation.

## Phase invariants

1. **No delta, no claim.**
2. **Completion and quality stay separate.**
3. **No concluded answer, no quality denominator.**
4. **A revision is registered with its prediction before it is measured.**
5. **Confirmation cases are quarantined and disjoint.**
6. **Transfer or annotate.**
7. **Everything is version-stamped, never alias-only.**
8. **Jev judges; OMP models generate.**

## Validation

- A deliberately truncated, progressing arm changes completion delta and leaves quality unchanged.
- A concluded OMP readiness run allows samples; truncated, lost, process-error, or terminal-error readiness refuses evaluate/compare with zero scenario samples.
- Refusals preserve terminal socket error messages and timeout completion states. Successful readiness records latency and optional host attribution without reading credentials.
- Transport failures are excluded from both denominators and counted per arm; stalled timeout/abort samples remain truncated and counted, with suspected-stall diagnostics and timestamps.
- A completed weak answer changes quality and leaves completion unchanged.
- A deliberately broken skill produces a negative paired delta detected end-to-end.
- Rule-target results aggregate to the skill while preserving the responsible rule.
- Changing one rule flips only replay segments that exercised that rule.
- A retained repair reproduces on unseen confirmation tasks and a second executor.
