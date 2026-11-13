# Historical optimisation attempts

Original observations are preserved below. Reverting a candidate for failing a
registered adoption rule does not prove its entire mechanism ineffective.

## The record

```
1  an exclusion moved from the tail into the trigger
   skill      keep-the-thread-across-boundaries
   predicted  two named negatives stop firing
   measured   1 of 4 negatives shut before, 1 of 4 after; the positive fell 3/3 to 2/3
   outcome    reverted

2  the missing case added to the trigger list, in the body's own words
   skill      treat-blockers-as-incidents
   predicted  a flaky-suite negative moves off zero
   measured   0/3 before, 0/3 after; routing identical, every sample to the same neighbour
   outcome    reverted

3  a discriminator added inside the skill, in a block built for that shape
   skill      test-first-by-evidence
   predicted  a coverage-chasing negative moves off zero
   measured   0/3 to 1/3, inside the noise floor; positives fell
   outcome    reverted

4  a gate row in the router naming the situation in the scenarios' own terms
   skill      the router
   predicted  two scenarios of an unreachable mode start firing
   measured   0/5 to 0/5 on both; negatives across five skills fell 68% to 60%
   outcome    reverted

5  a keyword added to an instruction that carried none
   skill      five skills with a state table
   predicted  the announcement rate rises
   measured   36% to 40%, intervals [29-43] and [33-47], overlapping
   outcome    kept on the owner's instruction, with no gain established

6  two rule lines rewritten to name where and in what form the report states them
   skill      test-first-by-evidence (rules/watch-it-fail.md, lines 26 and 56)
   predicted  the phase label and the verbatim red line reach the final report
   measured   phase label 1/5 to 1/4 concluded answers; concluded 5/6 to 4/6;
              judge decided-met 15/17 to 14/17; 2 samples per scenario
   outcome    reverted by the rule registered before the run (completion fell)

7  a tie-break added to §4: a broad context convention is contained, not extended
   skill      maintainable-code (SKILL.md §4)
   predicted  the first recommendation on god-context-refactor moves to explicit dependencies
   measured   target, hand-read: explicit 1/4 to 4/4; judge decided-met 17/19 to 23/24;
              development decided-met 61/63 to 63/67; confirmation judge unchanged
              (16/16, 17/18, 16/16 both arms); confirmation hand-read explicit 2/4 to 3/4
              (react 2/2 both, python 0/2 to 1/2), plugin control kept 2/2 both arms;
              completion 100% both arms everywhere
   outcome    reverted: the registered rule needed the judge measure to rise on
              confirmation too, and it did not

8  the not-applicable ledger removed, and two process reports bound to what was done
   skill      treat-blockers-as-incidents (SKILL.md, three lines)
   predicted  on four target scenarios, answers stating an unshown read, open or write
              fall to half or less (reference from an earlier screen: 8 of 16)
   measured   candidate against current, target rule preloaded in both arms, 4 samples
              per scenario, one grader: 9/16 to 8/16; every criterion met 7/16 to 8/16,
              one target cell 3/4 to 1/4; task criteria 16/16 to 14/16; guardrail 2/4 to
              3/4; turns rose in four scenarios of five; completion 20/20 both arms
   outcome    not adopted: the registered rule needed a fall of at least two samples
```

## What the record establishes

**These attempts did not establish the intended improvements.** Some observations
also show regressions. The comparison conditions and small samples limit what
can be inferred; the rows are not evidence that instruction text cannot help.

**The retained change was preference-based.** No gain was established, and the
reported measurement did not detect a cost. Absence of detected cost is not a
general guarantee of non-inferiority.

## What each one ruled out

- **Attempt 1:** moving this exclusion did not improve these negatives in this
  comparison. The positive drop is a regression signal, not a universal law of placement.
- **Attempt 2:** naming this case did not move three observed samples. That does
  not establish that descriptions never influence selection.
- **Attempt 3:** the change was declared inside the observed noise floor and
  positives fell. This is insufficient evidence for adoption, not proof that
  discriminators cannot repair compliance.
- **Attempt 4:** the trace was interpreted as a routing opportunity absent from
  this harness mode. Verify that architectural condition before applying the
  explanation elsewhere; a zero score alone cannot establish unreachability.
- **Attempt 6:** a rule that says where and how to report did not move the label
  out of the noise, and completion fell by one sample. Both lost candidate samples
  were the same long scenario timing out, so the drop is also within noise; the
  adoption rule required completion to hold, and it did not. At two samples per
  scenario only a large effect can show, so size the run to the effect predicted
  before spending a pilot on it.
- **Attempt 7:** the target moved in every candidate sample; on held-out cases the
  hand-read moved by one sample and the judge not at all, partly because one case was
  already at the ceiling in the baseline arm. A confirmation case the baseline already
  passes measures non-regression only; check the baseline arm before registering a
  "rises on confirmation" rule. The judge was not validated for content criteria when
  this ran (1 of 9 real pairs), so a rule tied to it can fail on the instrument.
  A reworded form of the bullet has been in `maintainable-code` §4 since `2ff50d2`
  ("When existing services receive a broad context, pass only the dependencies the new
  unit uses"). It was committed as an editorial clarification, apart from this comparison.
  It is not the candidate measured here, and no comparison of it is recorded in this file.
- **Attempt 8:** the wording did not move the measure. All eight labelled candidate
  answers named as "opened" or "read" the one rule the harness had placed in the prompt.
  With the target rule preloaded and no read event, this stage cannot separate that
  statement from an invented read, so a candidate about reported reads needs a stage
  where the rule is not preloaded before it is judged again. In the earlier screen of five
  skills, 20 of the 32 such labels in the skill arm rested only on a statement about
  preloaded text. The cost prediction failed too: output tokens fell in one target
  scenario of four.

## The candidates nobody has tried

Hypotheses not evaluated by the comparisons above, not the only options remaining.

- **The name.** Whether a more discriminating name helps remains untested. Name
  changes also affect references and discovery, so the intervention is broader
  than replacing one description sentence.
- **Ownership.** Two skills competing for an unanchored question may need one of
  them to stop claiming it, which is a decision for the owner rather than a
  wording change.
- **Accepting the behaviour.** A skill that opens on an adjacent case and then
  declines costs a load. That cost is measurable and may be smaller than the
  alternative.
- **The architecture.** If a trigger requires a routing opportunity this harness
  never supplies, another prose edit cannot create that runtime capability.

## How to add to this record

One block per attempt, in the shape above. The prediction goes in before the
run, not after it. A result inside the noise floor is written as such rather
than rounded toward the outcome that was hoped for.
