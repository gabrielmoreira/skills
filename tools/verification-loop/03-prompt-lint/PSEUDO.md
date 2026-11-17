# Phase 3: Prompt lint

Grounded in: **jev-rules-design §A1-A4** · **01-anatomy §2 (the prescription spectrum) and §4 (calibration findings)**. Paper licenses: evaluation-driven prompt optimization with constraint/task separation `[S]`; the smells study's balance findings; the audit's universalization and closing-contradiction evidence.

## Inputs

- One prompt / instruction block (system prompt, skill instruction section, task prompt), version stamped.
- For A3/A4: the **full text** (both instruments are meaningless without context; constitution #3).

## Output

`{constraintSeparation: score, overPrescribed: bool, underSpecified: bool, universalizations: [location...], closingContradictions: [location...], verdict}`: report-only.

## A1: Constraint/task separation (`score 0-4`)

```
constraintSeparation(prompt) -> score
    # 0 = constraints interleaved with task prose
    # 3 = clean layers
    # 4 = constraints explicit, prioritized, conflict winner stated
    criteria anchors:
      - standing constraints identifiable as a layer (never-do / always-do / format)
      - primary task separable from them
      - conflict precedence stated (which wins)
```

License: constraint separation as the optimization target `[S]`; NASA precedence clarity. Catches: instructions re-derived per turn; conflicts resolved by recency.

## A2: Prescription balance (`noul` pair: both directions)

```
prescriptionBalance(prompt) -> {overPrescribed, underSpecified}
    overPrescribed:  rigid step sequences where an adapting agent is expected
                     (Series-of-Commands pattern); no rationale tied to steps
    underSpecified:  no success criteria, no decision support at branching
                     points, Option Buffet with no default
    # honest report is the PAIR: the failure mode is imbalance, not a side
```

False-positive control (constitution #1): regulated/procedural domains legitimately prescribe rigidly: criteria exclude money/security/compliance contexts; the context label is part of the input contract.

## A3: Unsupported universalization (`noul`, position-sensitive)

```
universalizations(fullText) -> [location...]
    # "Does this text state as universal an obligation that its own body
    #  elsewhere qualifies, or that its evidence only supports locally?"
    # VALIDATION IS THE INSTRUMENT:
    #   positive: rule whose body carries an exception, full text -> flag
    #   negative: the SAME body without the universal opening -> pass
    #   fragment sensitivity: the rule's paragraph ALONE must NOT be flagged
    #     (if it is, the instrument is pattern-matching, not reading context)
```

License: the audit's calibration finding; the vendor-protocol trap ("always preserve reasoning" fails against documented per-vendor differences). This test is where judge-in-context is _the mechanism_, not a preference.

## A4: Closing contradiction (`noul`)

```
closingContradictions(fullText) -> [location...]
    # "Does the closing/summary section assert anything the body already qualified?"
    # planted pairs: universal summary appended to exception-rich body -> flag;
    #                same body, no summary -> clean
```

License: the final-check problem (audit: 6/15 skills erased their own exceptions in closing checks); Lost in the Middle for why endings get overweighted.

## Static predicates (deterministic, zero model cost)

Shape checks on a judge call before A1-A4 spend anything. A scenario task handed to an agent is not a judge call: on it only `P-01`, `P-02` and the unfilled-variable half of `P-04` run.

- `P-01`: the state exceeds the character budget. Above 30,000 it is a `defect`; above 24,000 a `flaw`.
- `P-02` (`defect`): opening and closing counts differ for one of the structural tags `state`, `scenario`, `rubric`, `criteria`, `instructions`, `context`, `rules`.
- `P-03` (`flaw`): one call bundles more than one question.
- `P-04` (`flaw`): the prompt has no `<state>` or `<scenario>` block and no `state:` string, or it still carries an unfilled `{{name}}` or `${name}` variable.
- `P-05` (`note`): the prompt text matches a conversational pattern such as "please evaluate" or "as an AI".

## Phase invariants

1. **Both-directions honesty (A2)**: a report that says only "over-prescribed" without the under-specification check is a spec violation: the spectrum, not a side.
2. **Position sensitivity is tested, not assumed (A3)**: the fragment-sensitivity negative is mandatory ground truth.
3. **Universalization findings cite two locations**: the universal claim AND the qualifying body text. A finding with one location is invalid output.
4. **Constitution #5**: A1-A2 are classification-grade (`smol` tier unless calibration says otherwise); A3-A4 are the hard semantic calls (cross-paragraph reasoning) and may require frontier; the split is measured in validation, not assumed.

## Validation

- Ground truth from the audit's own repair pairs: every repaired universalization/closing-contradiction must be flagged pre-repair and clean post-repair (the mirror set).
- Cross-vendor protocol set: "always preserve" style prompts must flag; per-vendor-qualified versions must pass.
- Position-bias control: swap body/summary order in a crafted case; the instrument must follow the _content_, not the position.
