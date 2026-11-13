# Phase 1 — Criteria lint (lint the linter)

Grounded in: **jev-rules-design §A5** · **02-evals-that-deserve-trust §1 tests 4-5** · paper license: _An Empirical Study of LLM-as-a-Judge: How Design Choices Impact Evaluation Reliability_ (criteria are the dominant reliability factor; describe situations, not degrees).

Build order #1: this phase gates every question string in phases 2-6. Nothing else ships until it does.

## Inputs

- A question under review: `{type: noul|choice|score, criteria: string, stateSample: string, license}`.
- Known answer pairs for validation (from phase 0).

## Output

`{score: 0..4, axes: {specificity, situationCoverage, dimensionality, alternativeTolerance}, verdict: pass|rewrite|reject}` — report-only; the author (or phase 0 gate) decides.

## The four axes (each its own Jev question; one dimension per question — constitution #6)

1. **Specificity** (`score 0-4`): does the criteria name _observable evidence_ — quotable text, countable events, verifiable artifacts — rather than adjectives ("clear", "good", "robust")?
2. **Situation coverage** (`score 0-4`): does it describe _situations with examples_ at each level, not degrees of a feeling? (paper: "describe situations, not degrees"; a level that cannot be matched against a state is not a level).
3. **Dimensionality** (`noul`): does the criteria judge exactly one dimension? "Is the report both accurate and readable?" must fail — split and re-gate.
4. **Alternative tolerance** (`noul`): can two correct-but-different solutions both pass? (Anthropic develop-tests: static graders reject valid creative solutions.) A criteria whose passing requires one canonical shape fails unless the task itself has one canonical answer.

## Pseudo-logic

```
function lintCriteria(q) -> verdict
    assertCanVote(question(lintCriteria))            # phase 0 gate
    state = assembleState(q.criteria, q.stateSample) # judge in context: criteria + a real state
    results = fanOut(state, [specificity, situationCoverage, dimensionality, alternativeTolerance])
    report = {score: weightedMean(results), axes: results, verdict: classify(results)}
    # verdict mapping — deterministic, report-only:
    #   any axis == 0                          -> reject   (question may not run)
    #   specificity < 2 || situationCoverage<2 -> rewrite
    #   dimensionality flagged                 -> split directive emitted, rewrite
    #   alternativeTolerance flagged && task is open-ended -> rewrite
    return report
```

## Invariants

1. **Test 4 (02-evals)**: no question string enters a phase's fan-out without a passing criteria lint. Enforced in phase 0's `assertCanVote`: it calls `lintCriteria` on the question's own criteria.
2. **Self-application**: the four axis questions must themselves pass criteria lint (they are questions too). The first validation act of this phase is linting itself.
3. **Correlation proof**: criteria-lint score must correlate with measured grader-human agreement on phase 0's pairs — an instrument whose high-scoring criteria do not grade better is measuring nothing and is revised, not trusted.
4. **Constitution #7**: each axis question carries its paper license; the license is checked at build, not remembered.

## Validation

- Positive set: the criteria strings already field-proven (they must score ≥3).
- Negative set: planted bad criteria — vague adjectives only; two-dimension criteria; degree-only scale ("0 = a bit, 1 = quite, 2 = very") — all must reject/rewrite.
- Agreement: run twice with swapped order (position-bias control); require consistent verdicts.
