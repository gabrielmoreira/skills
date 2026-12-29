# Phase 4: Eval lint (meta-evaluation)

Grounded in: **02-evals-that-deserve-trust §1 (the ten tests) and §2** · **jev-rules-design §C1-C5**. Paper licenses: SkillsBench (paired evaluation as the foundation) · HAAF (distribution over islands) · the mirror-discriminator field case · APO (generation/confirmation separation) · ECP `[S]` (cost as contract).

Before any new eval is authored or trusted, its _design_ is linted. The instruments here inspect eval designs and scenario definitions, not runs.

**Implemented: the static predicates only.** The Jev questions for C1, C2, C3 and C4 are specified here and have no code, so `EVAL_WORDING_FRAGILE` and the other semantic `EVAL_*` findings are design vocabulary that nothing emits today. A first implementation was removed on 2026-11-14: no `vloop` command ever called it and it was never validated. Known limit recorded before removal (2026-09-19): the C3 wording question could not separate the enshrined-wording field pair asked bare (0.15 against 0.37); only a defect-naming framing separated it (0.83 against 0.51), and that framing is leading. Neutral framing and atomic missing-word spans did not separate.

## Inputs

- Eval design doc / scenario definition: `{scenarios[], expectations[], gradingPlan, budgetPlan}`.
- For C3: the text of the rule/skill the eval tests (to detect quoted incidental wording).

## Output

`{pairedBaseline: bool, islandRisk: bool, wordingFragility: [location...], confirmationIndependent: bool, costDisclosed: bool, verdict}`.

## C1: Paired baseline (`noul`)

```
pairedBaseline(design) -> bool
    # "Does the design include a no-intervention control, and report a delta
    #  rather than an absolute?"
    # catches: "our skill scores 62%" with no control arm: the most common inflation
```

License: SkillsBench: the +16.6pp headline is meaningless without the 33.9% baseline arm.

## C2: Island test (`noul`)

```
islandRisk(scenarios) -> bool
    # "Do the scenarios sample a STATED distribution (difficulty x environment x
    #  failure-mode axes), or are they hand-picked instances?"
    # a design may pass by stating its axes and showing the sampling plan;
    # an unstated convenience sample fails
```

License: HAAF: property-level trade-offs are invisible to scalar leaderboards over disconnected instances. Validation seeds: one hand-picked fixture set (must fail), one axis-stated distribution (must pass).

## C3: Wording fragility (`noul`, needs the tested text as extra state)

```
wordingFragility(expectations, testedText) -> [location...]
    # "Do the expectations quote incidental wording of the rule under test,
    #  as opposed to observable behavior?"
    # two failure classes, both real finds:
    #   a) expectations that break on the next paraphrase (mirror-discriminator risk)
    #   b) expectations that ENFORCE the defective wording they were written against
    #      (the field case: an eval scenario enshrining pre-repair rule text)
```

This is the instrument that would have caught the live defect. Validation: the actual historical case (pre-repair wording expectation) is ground truth; post-repair expectation must pass.

`EVAL_WORDING_FRAGILE` (semantic `flaw`) is its finding. Expectations are split into shards that fit the state budget, each shard is asked once, and the finding is reported when the worst shard reaches probability 0.75. The detail gives how many expectations were checked.

## C4: Confirmation independence (`noul`)

```
confirmationIndependent(design) -> bool
    # "Is the confirmation stage independent of the generation stage:
    #  different instrument, blind grading, cases unused in generation?"
```

License: APO's dev/test separation; the constitution's "independent evaluations must be able to contradict the proposal". A design where the same instrument grades and confirms fails.

## C5: Cost disclosure (`noul`)

```
costDisclosed(design) -> bool
    # "Does the design record token/latency cost per run and state its budget?"
```

License: ECP's portable-contract concept `[S]`; the budget-partitioning discipline.

`COST_UNDISCLOSED` (static `defect`) is the mechanically observable case: the design has no `budget` field.

## Static scenario predicates (C2/C4)

- `RULE_WITHOUT_POSITIVE_SCENARIO` implements the rule/failure-mode axis of C2: when a loaded suite declares rules, every declared rule needs a positive scenario. Coverage may be declared by a rule target, `rule`, `expectedPrimary`, or `expectedAll`; negative activation scenarios do not satisfy positive coverage. No suite is not proof of coverage; bundle absence is a separate CLI contract defect.
- `SCENARIO_ANSWER_LEAK` implements the mechanically observable loss of independent confirmation in C4: a task or prompt cites a rule path, names the skill/rule routing answer, or explicitly dictates a diagnosis/remedy. A normal open question about a remedy is not a leak. Findings cite the scenario and the exact field; they are report-only screening flaws, not proof of a behavioral delta. Structural path/name disclosure is distinct from semantic paraphrase leakage, which this static tier cannot certify.
- `SCENARIO_TARGET_MISSING` implements the rule axis of C2 from the other side: coverage declared by a rule `target` the skill does not have covers nothing, so a scenario cannot be testing that rule. Report-only `flaw`, not `defect`, until the owner decides how scenarios of skills whose rules were folded into `SKILL.md` should be targeted (106 such targets across 13 skills on 2026-10-02); the selector `rule:<skill>/<path>` still matches them by path.
- `NO_SCENARIOS` (static `defect`): `design.scenarios` is absent or empty, so C2 and C4 have nothing to read.

### Collection scenario screening contracts (legacy C-check ports)

- **C-16 `SCENARIO_GATE_OVERLAP`:** protect multi-rule routing cases from verbatim gate vocabulary handoff. For a string `prompt` declaring at least two `expectedAll` refs, each reference must exist when its owner is observable; absent sibling owners remain unknown and are skipped. Map each entry table row's first rule basename to its left cell (last row wins). Distinct lowercase `[a-z][a-z-]{4,}` terms, excluding the legacy stop words, must overlap the prompt by no more than 40%, measured only on rows with at least two terms. A missing observed reference or overlap strictly above 40% emits a report-only `flaw`. This lexical proxy cannot distinguish natural domain vocabulary from answer leakage, so it is not C4 certification.
- **C-17 `SCENARIO_PROMPT_PROXY`:** protect visibility of over-narrated, fixture-free tasks and unsupported provenance labels. A string `prompt` fails the legacy compound screen when it lacks a legacy imperative/question opening, exceeds 45 whitespace words (160 if at least two distinct constraint-pattern categories match), and has no fixture at `evals/fixtures/<id>`. A declared truthy source other than `invented` additionally requires two constraint categories and a nonblank string `sourceNote`. Emit report-only `flaw` for each failed condition; fixture existence is supplied as an observation, never inferred from a declared path. Imperative opening, length, constraint markers and provenance-note presence are faithful proxies, not proof of realism, difficulty, answerability, or authentic provenance. Task-only scenarios are not silently substituted for the legacy prompt field.

Both predicates are pure over design text and caller-supplied existence observations. `observeScenarioFiles(root, skillName, scenarios)` obtains fixture/ref existence for CLI callers without model calls; unobserved existence is not asserted absent. The manifest-only input boundary remains: undiscovered legacy scenario files are not claimed covered. These explicitly licensed collection screens are observations outside C1-C5 authority, preserving the no-false-authority invariant.

### Deterministic verifier controls

`vloop lint` and `vloop verify` both enable this async observation step, so both execute the
verifiers a repository declares. `lint` was file-only before; it then reported every declared
verifier as uncalibrated, however good, so the finding could never be cleared. Every
scenario declaring a `verifier` must declare an eval-relative `controls` directory containing
`wrong/` and `right/` workspace overlays. Resolve fixture, controls and verifier paths inside the
eval directory before executing anything. For each side, copy the fixture into an independent
temporary workspace, apply that side's overlay, execute the same verifier from that workspace,
capture its exit/output and remove only that temporary workspace. No model or judge is called.

The phase owns the decisions; shared execution only returns exit/output/failure:

- `VERIFIER_CONTROLS_MISSING` (defect): controls are undeclared, either side directory is absent,
  the fixture directory is absent, or the verifier file is absent.
- `VERIFIER_ACCEPTS_WRONG` (defect): wrong control returns exit 0.
- `VERIFIER_REJECTS_RIGHT` (defect): right control returns a nonzero numeric exit.
- `VERIFIER_CONTROL_ERROR` (defect): an execution cannot produce an exit (timeout, unsupported
  interpreter/file extension, spawn/copy failure). An infrastructure error is not a rejection.
- `VERIFIER_NOT_CALIBRATED` (flaw): a declared verifier has no control execution observations,
  because the caller of the static predicates did not run them.

The static decision is pure over these observations and cites the scenario/control plus command
output. Both sides must be observed; no opt-in observation means a declared verifier is
uncalibrated, not clean. A verifier accepting wrong and rejecting right produces both findings.
Controls are author-labeled counterexamples; passing does not prove their labels, comprehensive
coverage, arbitrary program isolation or skill effect. Fixture test/spec assertion inventory is
reported separately and does not silently turn undeclared tests into calibrated verifiers.
Both successful and rejected control exits/output are recorded at
`summary.verifierControls[target][scenario]` in the validated report. This is execution evidence,
not an extra quality vote. Run each selected scenario once even when selectors overlap.

The first `test-first-by-evidence` verifier checks retry recovery, the three-attempt bound,
immediate success, a wait before each retry, that an HTTP error reaches the caller, and that every
attempt carries the token, method and amount. It uses a transport boundary fake. It does not assert
timer implementation calls, the backoff curve, which HTTP errors are retried, or process criteria.
The wrong overlay is a near miss: a correct retry with no wait. Both overlays are development
controls for this limited license, not held-out skill-effect evidence.

## Phase invariants

1. **Report-only, per-test**: each test reports independently; a design is not "bad", it fails named tests: the fix is always actionable (add a control arm, state axes, reword expectations).
2. **C3 requires the tested text**: without it the instrument runs in _unknown_ mode and says so (honest unknown); it never guesses from expectations alone.
3. **Meta-consistency**: this phase's own questions must pass phase 1 (criteria lint) and phase 4 C1-C5: the eval lint is itself an eval and eats its own cooking.
4. **No false authority**: findings map 1:1 to the ten tests of 02-evals §1; an eval defect outside those tests is reported as _observation_, not as a test failure.

## Validation

- Historical set: the known scenario-defect case (enshrined wording) must be caught by C3; the repaired version must pass.
- Synthetic negatives: absolute-score design (C1 fail); five scenarios, no axes (C2 fail); self-grading design (C4 fail); budget-less design (C5 fail).
- Agreement check: two orderings of scenario presentation must yield the same verdicts (position control).
