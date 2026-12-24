# Evaluation design

## Define the contract before the candidate

Record the user outcome, required inputs, permissible alternatives, prohibited effects,
and evidence that success is possible. Use an executable reference or independently
checked worked solution where feasible. Its implementation is not the only acceptable
answer. Missing prerequisites should produce a justified refusal, not a fabricated result.

Separate three questions:

1. **Discovery:** does the harness expose and select appropriate guidance?
2. **Conditional usefulness:** given relevant guidance, does produced work improve?
3. **End-to-end usefulness:** with normal discovery and surrounding instructions, does the
   whole task improve, including costs and failures?

A forced-read component experiment answers the second question only. A routing score
cannot answer the third. An easy task remains a useful regression control even if a
lexical baseline also solves its routing; it simply offers little evidence of difficult
semantic discrimination.

Check exposure before interpreting either comparison. A discoverable skill that no
sample opened has not tested its wording. For content utility, preload each arm's
own entry and targeted rule, leave the no-skill arm empty, and record the injected
bytes. Keep normal discovery as a separate experiment; an explicit read counter
cannot detect content already supplied in the initial system prompt.
A criterion graded from tool events has the same blind spot: an answer that names the
preloaded file as read is labelled an unshown read. Decide before the run how those
labels are set apart, and read each one.

**Method contribution is a fourth question.** Give method-assisted and unaided
optimisers the same starting skill, evidence, permitted tools and feedback. The
control should receive a competent neutral task, not deliberately poor advice.
Only method exposure differs. Freeze each resulting candidate and compare the work
it helps produce on cases neither optimiser used for selection. The optimisation
attempt is a sample unit; hundreds of checks on one chosen rewrite are not hundreds
of independent demonstrations of the method. Include optimisation cost and refusals.
A known defect can be a legitimate input, but cannot become a discovery claim.

Retrospectively applying the method to claims that informed its design is useful
calibration material, not confirmation. A method that correctly rejects those claims
has not yet demonstrated that it generates better skills on new work.

## Build realistic task families

Use reported defects, authorised and sanitised traces, public tasks, or explicitly labelled
synthetic fixtures. Include the state the task needs: files, dependency contracts, permissions,
initial records and tool responses. Keep the environment consistent across turns.

Select relevant dimensions rather than generating a Cartesian product without purpose:

- normal success, empty/absent input and boundary values;
- plausible ambiguous instructions and valid alternative solutions;
- tool failure, delayed rejection, partial batch success, pagination and incomplete results;
- refusal when a prerequisite or authority is missing;
- conflicts between new guidance and existing required behaviour;
- recovery after a failed action without duplicate side effects.

Perturbations must preserve the intended API contract. A fake asynchronous dependency
that can never reject will not test rejection ownership. A simulated environment is a
hypothesis: compare important transitions against the real runtime before trusting it.
Do not claim a fixture reproduces production prevalence or all failure modes.

## Separate selection from confirmation

Assign whole task families before candidate selection. Renamed entities, parameter changes,
and paraphrases of the same solution belong to one family, not independent evidence.
Hashing scenario IDs does not establish this separation. Preserve provenance and inspect
near duplicates by meaning, not just lexical overlap.

Development data can be examined freely for improvement. Selection data chooses candidates
and therefore is not untouched confirmation. A final set stays out of candidate decisions.
If its results inspire another edit, label it development and obtain new confirmation cases.

Independence has several dimensions. Say who designed cases, who changed the skill, who
constructed the oracle, which outputs each could see, and where access was technically
restricted versus merely procedurally withheld. A second answer from the same model is
not an independent expert replication. Same-author synthetic fixtures remain a limitation
even when candidate labels are hidden.

## Choose and challenge the grader

Prefer observable outputs and final environment state. For code, execute the produced
implementation. Keep the oracle outside the candidate-editable workspace. Check the
returned value, error identity, persisted state and required ordering rather than the
presence of a particular API, phrase or number of edits.

For advice, try a **right decision with a wrong implementation**. Hold the
recommendation fixed and change a calculation, a command or an exception.
Would someone following it get the promised result? Grade the decision and
the supporting work separately. A correct headline cannot rescue a faulty
procedure. Count an optional detail as material if relying on it could change
the outcome, not because it differs from a preferred style.

For example, a script should continue on success and on a documented no-op,
and stop on malformed input. A proposed branch handles the latter two but
aborts on every other status. A check of only the two named exceptions passes
the broken script. Exercise normal success too, and accept any implementation
that preserves all three outcomes.

Before spending on new samples, try the grader on saved outputs or small controls:

- a working solution and, where feasible, a materially different correct one;
- a known defect for each important protected behaviour;
- an empty response, swallowed error or broken prerequisite where applicable;
- irrelevant verbosity and unsupported assertions of success.

Record which defects it detected and which remain invisible. Mutations validate the
specific checks they exercise, not the completeness of the rubric. A test error or a
missing runtime is not a meaningful negative control.

When judgement cannot be mechanical, freeze an anchored rubric and calibrate against
expert-reviewed cases with known disagreements. Hide candidate identity, randomise order,
allow ties/abstention and preserve reasons. Check position, verbosity and style sensitivity
by swapping order or changing irrelevant presentation. Report unresolved grader disagreement;
do not pick the judge that favours the candidate. Route/trajectory constraints are legitimate
when the task actually requires them, for example approval or prohibition of secret disclosure.

### Reuse a judgement protocol, not a universal quality score

For prose, document placement or architectural advice, reuse the comparison record
and grading procedure. Replace the domain contract and calibration anchors, not the
whole experiment platform. A mechanical oracle is one implementation, not a boundary
on which skills can be improved.

Prepare a packet containing the task and initial files, authoritative constraints,
accepted alternatives, protected outcomes, and anonymised final artifacts. Keep
method/arm names and self-reported scores out of the grading view. Each criterion
returns `met`, `not met` or `unknown`, an artifact location and the supporting fact.
Separate required constraints from preference; never average a critical violation
away with several cosmetic successes. A location or quote supports inspection but
does not replace the judgement.

Audit the rendered packet, including temporary paths, failed reads and tool results,
for arm names; hiding metadata alone is insufficient. Preserve each adjudication's
criterion, input packet, label and evidence. A fresh grading call is not independent
model replication unless the resolved model identities are known to differ.

For example, when a repository names a canonical setup document, an accurate update
in that document and an accurate linked subsection can both be acceptable. A polished
new competing source, an unsupported configuration claim, and a summary saying the
document was updated when no artifact changed are negative calibration examples.
An absent repository placement policy can make a choice genuinely uncertain; the
grader must not invent that policy to obtain a binary answer.

Have domain reviewers establish the expected calibration decisions and disagreements
before candidate grading. Include correct alternatives, attractive wrong answers and
insufficient-evidence cases; then swap presentation order and irrelevant style. If
the actual grader does not distinguish those anchors, revise the instrument before
using it. Report scope and unresolved disagreements. A written rubric that nobody
has exercised is still unvalidated, just like an unrun executable oracle.

## Sampling and summaries

Balance coverage of important failure classes, not necessarily counts at 50/50. Report
class-specific results and, if justified, a separately weighted deployment estimate with
its weights and source. A positive/negative ratio alone neither causes nor proves overfiring.

Distinguish task, trial, assertion, tool call and session. Repeated rollouts on one task
estimate run variability, not breadth over tasks. Assertions within one artifact are correlated.
Do not treat hundreds of trace records as hundreds of independent successes.

For binary tasks report successes/attempts per arm and paired wins/losses/ties. For a chosen
primary measure report its effect and interval, the interval method and sampling unit. A
paired task-level bootstrap can describe sampled-task variation when there are enough
families; with very few families report raw effects and the broad limits rather than a
precise population claim. A binomial interval assumes independent Bernoulli trials and
should not silently replace a clustered analysis.

Predeclare a meaningful improvement or acceptable non-inferiority margin and
explain why. Overlapping arm intervals do not test the paired difference.
A null result does not establish equivalence.

When both versions pass everything, inspect a passing pair before adding cases.
If a real defect passed, preserve the original scores, repair the criterion and
rescore saved outputs from **both** versions as development evidence. If both
really work, keep the case for regression coverage. Seek a different task only
when an observed failure or credible risk warrants it.

## Wording micro-tests and pressure scenarios

A wording micro-test is development evidence, not confirmation. Reuse comparable
failures if available. To ask whether guidance is needed, start with a realistic
no-guidance control. To repair a failure with guidance present, start with the
current version. If the task offers no way to distinguish the alternatives,
keep it as a regression check and stop the wording search.

Use fresh contexts with the surrounding skill or template intact, not an isolated
sentence. Choose repeats from the variation that matters to the decision and the
available budget. Read scorer matches: quoted text and template echoes can pass
without compliance. Report spread as well as the mean.

A rule an agent knows but skips under pressure is not tested by asking it to recite the
rule. Recreate the pressure that made the shortcut attractive, with concrete
options and consequences. Combine pressures only when they plausibly occur
together. Capture the actual excuse, not one invented to justify another rule.
Check the repair against that scenario before testing transfer. Keep ordinary
triggering and normal-path outcomes as held behaviours beside the pressured one: a cut can
leave triggering intact and still break compliance under pressure (experiments.md, "Pick
the intervention scale").

Match the scenario to the content: pressure for discipline rules; application, variation
and missing information for techniques; recognition and counter-examples for patterns;
retrieval and gaps for reference material.

## Validity failures

Unexpected model/provider, truncated output, failed runner startup, invalid initial state,
missing artifacts or evaluator failure are separately recorded. Preserve the denominator
of attempted trials; do not silently drop inconvenient outcomes or count them as skill failures.
An artifact that genuinely hangs or crashes under a valid task can be a task failure; a
harness that could not run the artifact is an infrastructure failure. Explain the distinction.

Before interpreting scores, inspect representative successes, failures, all unexpected
regressions and grader disagreements. Confirm that the checked artifact is the one the
agent produced, not a later repaired copy.

## Denominators and unusable criteria

These readings come from one measurement gate: fourteen skills, none versus HEAD arms,
four samples per arm, 600 s, one model. Each is a decision with the alternative it rejected,
and each is scoped to what that gate observed rather than to a general law.

- **Read a scenario twice, and register which reading carries the decision.** Under
  all-or-nothing scoring a single criterion that both arms score at zero floors every sample, so
  the scenario reads broken and hides a real difference. Report both labels, and state which one
  the adoption decision uses: the gate in this study used the zero-in-both-arms-dropped reading,
  on the recorded ruling that such a criterion is an instrument defect to repair rather than a
  requirement that held. Two cautions that ruling does not license: a zero in both arms never
  by itself separates an unsatisfiable criterion from a real skill failure, so the defect label
  still needs the rubric reviewed for feasibility or an experiment that makes the criterion
  satisfiable; and the measured reading stays in the record as the sensitivity. Dropping the
  criterion from the scenario was rejected: its text is the record of what happened.
- **Keep the design count visible.** Transport failures are excluded and never retried, and
  an arm left below the planned four samples is reported as limited, with its scenario
  excluded from the adoption gate: the fractional label rule will still return a verdict at
  one sample. Counting a reduced arm as if it were complete was rejected as the cheapest way
  to manufacture a discriminating scenario.
- **Exclude contamination at classification, after grading, and widen the detector.** Three
  classes, cheapest to miss first: another skill's tree read from disk; the measured skill's
  own tree read from disk; and the measured skill's `evals/**`, which states the criteria and
  therefore leaks the answer. A `skill://` read of the target's own rules is the exposure, not
  contamination. Match a configured sample to its packet by normalized full transcript path,
  never by basename, report configured, matched, unknown and packet-less samples separately,
  and refuse to classify when a configured id appears in no run record. Exclude at trial
  level, then read the remaining arms: a scenario is unusable only when its clean counts fall
  below the design, so report flagged attempts, excluded packets and packet-less samples
  separately and never let a flagged attempt imply its neighbours are void. Criteria leakage is
  the strongest class, because the packet may have answered from the rubric, and it invalidates
  the trials that read the file rather than the whole skill. Re-grading or deleting the packet
  was rejected: it edits frozen evidence and loses the record.
- **Blindness is a property of every file a grader reads.** A run summary that writes arm
  labels into a shared document breaks blindness for each later reader, even when the
  packets are anonymous. Hand graders packets only, or redact the summary first. Trusting
  the reader to ignore the label was rejected; the exposure cannot be undone once read.
- **A scenario can move between phases without any skill change.** A later run's answers
  can leave one criterion at zero in both arms and flip the scenario to saturated. Check the
  earlier phase's packets before treating that criterion as an instrument defect, and before
  reading either label as a property of the scenario.
- **Register the repair budget, and do not read it as a result.** Stopping conditions belong in
  the registration; the budget spent here (two rounds per skill) is written in this plan's own
  evidence, not offered as guidance on what another skill can absorb. Reporting the number at
  the budget was kept and a third round was not started, because the second round's returns did
  not justify one, not because more rounds cannot help.
- **Read exposure before explaining a null result.** Candidate trials that loaded the skill
  were 15/16, 17/24, 12/20 and 3/20 across four of these skills, and the skill at 3/20
  produced no discriminating scenario. Content explanations for a null are premature while a
  large share of candidate trials never opened the skill.
