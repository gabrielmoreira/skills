---
name: optimising-skills
description: >-
  Use when an existing skill has a concrete defect, an observed task failure,
  unnecessary work, confusing triggers, unreliable guidance, or a regression, or
  when a rewrite, trim, or ablation has to be shown to help rather than assumed.
  A textual correction can be reasoned; a claim of better behaviour needs a
  comparison against a baseline. Not for creating a new skill, reviewing a
  completed change, or repairing a runtime failure by adding prompt
  instructions.
---

# Optimising Skills

**Would the user get the right result if they followed the answer?**
Start with a real task, a saved failure or a concrete risk. Check the work
before its score. Spend more where it prevents a consequential error; cut
work that changes neither the result nor its safety.

## Choose the depth the question needs

| What you have | Read |
| --- | --- |
| a contradictory rule, misleading example, suspected failure, wasted work or a collection to triage | [Diagnosis and intervention](references/diagnosis.md) |
| a dubious score, a passing answer with a defect, a proposed test, competing wordings or a rule skipped under pressure | [Evaluation design](references/evaluation.md) |
| a candidate to compare, or text to cut, move or restore | [Experiments and decisions](references/experiments.md) |
| a measurement tool, session trace, cost claim, or missing observation | [Instrument contracts](references/instruments.md) |
| a recommendation attributed to a vendor, paper, or another collection | [Evidence and transfer](references/evidence.md) |
| a claim that a wording approach has already been disproved | [Historical attempts](references/falsified.md) |

Open only what can resolve the next decision. A counterexample and the
corrected rule may be the entire result.

## Make the current state visible

Know the state before each step. Report it when it changes, in plain words, with its
evidence and next action. The codes are for this page. The reader has never seen them,
so write "the failure is confirmed, the cause is not", not `opt/MEASURED`.

| State | What is established | What it permits next |
| --- | --- | --- |
| `opt/UNVERIFIED` | A reported problem, not yet a checked cause | Inspect the observation and instrument |
| `opt/MEASURED` | A checked observation or reproducible semantic contradiction | Distinguish competing explanations |
| `opt/CLASSIFIED` | A bounded diagnosis, with alternatives and gaps | Choose a repair or behavioural hypothesis |
| `opt/PREDICTED` | A frozen intervention, comparison and decision rule | Run the authorised comparison |
| `opt/DECIDED` | Evidence supports a scoped keep, revise or revert decision | Apply within authority and record the limits |
| `opt/UNPROVEN` | The intended benefit remains unsupported | Preserve nulls, acquire discriminating evidence or stop without a win claim |

An objective repair can move from a checked contradiction to `opt/DECIDED` without
a behavioural experiment. A phase name never supplies missing evidence.

## Begin with a decision, not a metric

Name the error or wasted work, the outcome to preserve and the cost of changing it.
For advice, check the recommendation **and** what the user relies on: recompute
a decisive figure or trace the proposed steps through success and failure.
If the test accepts a materially wrong answer, fix the test before tuning the skill.

- **Objective repair:** quote the incompatible conditions or reproduce the broken
  example. Repair the source and affected references. Check the same failure no
  longer occurs. Claim corrected semantics, not improved model performance. No
  paid call: run the free checks and record the edit as unmeasured.
- **Behavioural hypothesis:** specify what should change in produced work, why,
  what would count against it, and which other outcomes must not regress. Follow
  the experimental path below, sized to the claim.
- **Fault outside the skill:** retain the evidence and hand the repair to the
  owning layer. A missing dependency, truncated tool response or broken grader is
  not repaired by a stronger MUST.
- **No worthwhile change yet:** if the problem is speculative or no available
  check could change the decision, stop. State what would reopen it. Do not
  invent a harder task to justify a rewrite.

## The experimental path

**Size it to the claim before step 1.**

- **One behaviour or cost question:** screen the target and the nearest case
  that must still work. Add cases for distinct risks. Use steps 1 to 4 then 6.
  Report observations, not a confirmed effect.
- **The whole skill or an effect claim:** use all six steps.
- **Before paying**, give the budget including grading and retries. What result
  would change the decision? If no feasible result would, use a cheaper check
  or stop.

1. **Check the observation.** Inspect the task, starting state and actual output.
   Verify the failure is real and the grader accepts a valid solution but rejects
   a plausible wrong one.
2. **Name competing explanations.** Routing, unavailable content, instruction
   ambiguity, model capability, conflicting rules, harness, environment and judge
   are hypotheses until discriminating evidence supports one.
3. **Register a candidate.** Freeze the baseline, task families, relevant runtime
   settings, intended benefit, regression limits and decision rule before results.
   **A restart writes to a new place.** Keep the earlier result, invalid or failed
   ones too, and say why it does not count. Overwriting it destroys the evidence.
4. **Compare on development cases.** Change a coherent mechanism, retain failures,
   inspect produced artifacts, and investigate unexpected regressions. More trials
   reduce sampling noise; more distinct tasks test breadth. They are not substitutes.
5. **Lock and confirm.** Choose using development/selection evidence. Confirm the
   frozen candidate on cases not used to choose it. If confirmation informs another
   edit, it has become development data; do not reuse it as independent proof.
6. **Decide and bound the claim.** Keep, revise, revert, or leave inconclusive.
   Report task outcomes, effect, uncertainty, costs, regressions and tested scope.
   Stop or change the question when further observations cannot inform the decision.

No automatic revert, publication, data transfer, or spending beyond the authorised
workflow is licensed by these steps. Preserve the baseline and ask where authority
or an irreversible consequence is genuinely unresolved.

## What a useful result includes

For a repair or a stop, give the evidence, decision and remaining limit.
For a comparison, show what the user got, what broke and what it cost:

- **Correctness first.** Reject a change that breaks a requirement. Report
  failures by kind, including unsafe actions and unjustified refusals.
- **Weigh the difference.** What error or rework does the extra step prevent?
  Compare that benefit with its cost across expected uses. Count retries,
  reviews and upkeep, not just tokens. Keep unknown costs explicit.
- **Recommend an action.** A verified gain can justify more work. For comparable
  quality, prefer less total work. If the test cannot tell the versions apart,
  keep the baseline unless a verified repair or an explicit preference justifies
  changing it. Say what would reverse the decision.

Report comparable inputs, controls, sample unit, missing or invalid trials,
effect and uncertainty. A tie is not proof of equivalence.

## Boundaries

- Creating, splitting or renaming a skill belongs to `authoring-verifiable-skills`.
- Reviewing an existing change belongs to `evidence-backed-review`.
- Diagnosing an unknown runtime failure belongs to `debugging-by-evidence`, or to
  `treat-blockers-as-incidents` when the failure is in the environment and not the change.
- Manual invocation is not inherently a routing defect. A late first read is not
  proof that a router caused it. A flat skill need not open a separate rule file.
- Source recommendations are conditional inputs. See the evidence register before
  transferring instructions about context, tool loading or reasoning protocols.
- A successful pilot supports its tested setting, not this method's universal efficacy.
- **A direct instruction from the user outranks anything here.** A preference is a valid
  reason for a change; report it as a preference, not as a measured gain.
