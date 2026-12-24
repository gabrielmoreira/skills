# Experiments and decisions

## Register the comparison

Keep a dated record before the run containing:

- the problem, causal hypothesis, plausible rival and expected user benefit;
- baseline and candidate hashes, task-family provenance, selection/confirmation membership;
- model/provider, effort, harness version, prompt hierarchy, available tools and skill set;
- initial state, permissions, context/memory policy, timeouts and relevant runtime versions;
- primary outcome, cost measures, regression guardrails, invalid-trial policy and decision rule;
- planned repeats, arm order and the conditions for stopping or acquiring more evidence.

A threshold needs a task rationale. It is not justified by being round or easy to check.
If variance is unknown, a labelled exploratory run can estimate feasibility and noise;
those observations cannot then masquerade as untouched confirmation.

## Choose controls for the question

**Current versus candidate** asks whether the proposed change helps. Add **no skill**
when the question is the skill's contribution, or when both versions may merely repeat
what the model already knows. A no-skill arm must have otherwise equivalent task context,
permissions and tools. Do not hide necessary task facts from it.

A lexical router can describe vocabulary shortcuts, not task correctness. A known-good
implementation calibrates the oracle, not the model. An untouched neighbouring task can
reveal drift or regressions, but its stability does not prove all confounds absent.

Pair arms on tasks and initial state. Interleave or randomise arm order so time, cache
warming, load or changing services do not line up with the candidate. A baseline rerun is
valuable when service behaviour can change; record why a frozen historical run is comparable
before reusing it. Pin model fallback off or stop when a different model serves a trial.

## Pick the intervention scale

A coherent one-mechanism change makes attribution easier. It need not be one line.
Fixing an example and its contradicting ownership rule can be one intervention. Record
all components. If several independent levers change together, the result belongs to the
bundle unless an ablation or factorial design separates their effects.

Candidate mechanisms include scope clarification, a corrected procedure, examples that
teach missing distinctions, removal of duplicate instructions, altered discovery, and
reduced tool exposure. Effects may interact: removing a warning can work alone and fail
when another skill suppresses the remaining safeguard. Test important interactions rather
than assuming each component has an independent additive effect.

A cut is an intervention too. Rationale, rebuttals, red flags and excuse rows can look
like restatement and still hold behaviour under pressure. In one recorded case, reducing
five prose rebuttals to bare table rows dropped compliance under a tests-after pressure
scenario from 8/10 to 5/10, while ordinary triggering stayed 5/5 in both arms; folding each
rebuttal into the row it answered restored the pressured behaviour (see evidence.md,
Superpowers). Before removing such text, register the pressured behaviour it may carry as a
guardrail and run that scenario in both arms. A trigger-only or normal-path check would
have passed the harmful cut.

**Before moving text, try the task without it in view.** What must the agent
know to make the next decision? An example may be the only place that specifies
a failure response. Keep that requirement at the decision point; defer the
worked example only if the reader can tell when to fetch it. Read both versions
for lost conditions and exceptions, and follow the links in the delivered
package. Missing files are a broken candidate, not token savings.

Test a description edit separately from a body edit. For each changed exclusion,
pair a task it should turn away with a similar one it should accept. If setup
always opens a router first, observe the subsequent domain choice. A simulated
choice from a list cannot establish real activation. See [SkillReducer](evidence.md#skillreducer).

Wording that was tuned against observed runs (excuse rows, red flags, phrasing aimed at a
named rationalisation) changes only with before/after evidence on the behaviour it targets.
Absence of a current failure is not that evidence: when a no-guidance control is also clean,
the counterfactual is unmeasured, so retain the guidance without crediting it, or remove
it as a cost decision stated as such.

Automatic prompt optimisation can generate candidates from development errors, search
several alternatives and select them using held-out selection data. Natural-language
"gradients" are feedback-driven edits, not numerical derivatives with a guarantee of descent.
Keep candidate generation, selection and final confirmation distinct. Beam width, number
of candidates and stopping conditions are experiment choices, not universal skill rules.

## Run a recoverable iteration

Use the project's existing artifact location. A minimal iteration record holds the
registration, frozen arms/configuration, task inputs, raw trial outputs, verifier results,
usage/latency and the keep/revise/revert decision. Hash inputs and the scored artifact.
Do not edit a live arm while it is being read. Reproduce a saved failure without silently
regenerating the output or substituting a newly changed task.

For the next iteration:

1. Compare observations with the registered prediction, including guardrails.
2. Inspect the actual failure, not only its label. Rule out an invalid task or grader.
3. Decide what new evidence justifies another candidate. If a valid failure
   points to a specific cut, propose restoring just that part. If the remaining
   benefit no longer matters, keep the original. Without a new explanation,
   stop rather than trying more paraphrases.
4. Record what the previous run established and what it did not. Preserve nulls and regressions.
5. Freeze the next candidate before testing the failure and its neighbouring
   cases on development data. Acquire confirmation only after selection.

A past local null requires a new rationale for repeating an identical comparison, but it
cannot forbid all future uses of a technique on other tasks or models.

## Decide without manufacturing a win

- **Keep for demonstrated benefit:** the primary outcome meets the stated bar,
  guardrails hold and the comparison is valid. An extra step may be worth its
  cost. Show which errors it prevented and who bears the additional work.
- **Keep as a repair or preference:** state the verified defect or the owner's
  choice separately. Neither proves a general improvement.
- **Keep for savings:** compare total work over the same tasks, including failed
  attempts and correction. Show that required outcomes hold and other losses
  stay within a justified margin. Fewer tokens alone establish only token savings.
- **Revise:** a specific observed failure supplies a new hypothesis. Confirmation that
  informs revision is now development evidence.
- **Revert:** the registered harm occurs or the change does not justify its added burden.
  This operational decision is not proof that the entire mechanism is ineffective.
- **Inconclusive:** insufficient discrimination, sample size, scope or valid trials. Report
  what observation would resolve it. Never round this toward the preferred conclusion.

Stop when the question is answered at its required precision, the remaining uncertainty
cannot affect the authorised decision, a guardrail is violated, the instrument is invalid,
or further work requires a different layer or authority. Do not use an arbitrary number
of flat iterations as evidence that the search space is exhausted.

## Adoption and transfer

A forced-read pilot does not establish normal discovery. A fixture experiment does not
establish production prevalence. A single model/effort does not establish portability.
Move from component tests to normal harness composition and broader tasks in separate
comparisons when those claims matter. Retain rollback information and revisit evidence
when the model, task distribution, tool protocol or surrounding instructions change.

The [TypeScript content and reduction pilot](typescript-content-pilot.md) separates
rubric-preferred architecture from task correctness and prompt length from task cost.
Its numerical reduction gates passed, but the cut was reverted: benefit and independent
grader identity were not established. Use it as an instrument/decision example, not
evidence that following this method produces better skills.

The [async ownership pilot](async-ownership-pilot.md) is the one comparison of this
method against unaided optimisation: both arms passed 12/12 artifacts, twelve paired
ties, and the method-assisted arm used more tokens. **Utility of the method was not
demonstrated.** Say so when someone asks whether following these steps pays.

A rollout or shadow comparison needs its own privacy, permissions and side-effect policy.
Do not send private traces to a model or publish them merely because a local scanner found
no matches. The instrument contract owns what was actually sanitised.
