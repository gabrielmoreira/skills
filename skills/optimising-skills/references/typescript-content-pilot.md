# TypeScript content and reduction pilot

## Decision

**Revert the 21-word deletion. Utility of the optimisation method is not demonstrated.**
The reduction cleared the registered numerical regression gates, but did not demonstrate
lower total task cost or improved work. The required different-model grading condition
could not be verified. Independent inspection also showed that the strongest measured
signal concerns architectural steering, not uniquely correct task completion. Retaining
the original rule text is the conservative adoption decision, not a claim that those
21 words are necessary or that all reduction is harmful.

Keep the harness exposure control, the corrected evaluation contracts and the measurement
lessons. Do not use this pilot to promote the method across other skills.

## Question and frozen conditions

Recorded 2026-11-02, before acquisition, in the retained local registration. Baseline
skill and harness: commit `fd518b7`. Generator `opencode-go/deepseek-v4.1-flash`,
thinking off, OMP 18.14.2, Bun 1.4.2, timeout 600 seconds, concurrency 4, eight samples
per arm per scenario. All 608 enrolled generations concluded; no infrastructure
exclusions or suspected stalls were reported.

Three rules in `typescript-skills`:

- R1: `typescript-boundaries/rules/raw-input-to-internal-model.md`.
- R2: `typescript-error-handling/rules/define-app-error-semantics-early.md`.
- R3: `typescript-testing/rules/contracts-and-characterization.md`.

The harness's `--preload target` supplied each skill arm's own entry and targeted rule
before the task. The none arm received neither. Additional skill reads remained possible;
this compares the loaded skill package, not an isolated rule sentence. It does not test
normal discovery or the optimisation method against a competent unaided optimiser.

The baseline rule content identities recorded by the harness were R1 `8a5528e0238003b7`,
R2 `2c84bcf751d62563`, R3 `6201e68b296c119d`; the candidate changed only R1/R2
among existing skill files, to `3090d30b4c645e24` and `595f339c284341f4`.
The candidate tree also contained generated control/smoke files absent from HEAD. A targeted
argument scan found no direct access to evaluator/control files in stage1 or stage2;
this is not an OS sandbox or proof against every possible indirect access.

## Intervention and decision rules

Deletion-only candidate, frozen before its comparison:

| Rule | Removed text | Words before / after |
|---|---|---:|
| R1 | “None of them check anything.” | 359 / 354 |
| R2 | “A script may need only `Error` and `cause`.” and “That is the contract, and it is enough.” | 389 / 373 |
| R3 | Nothing after review | 414 / 414 |

A provenance/structure checker passed. The author and a second reader, blind to results,
read the dropped sentences for meaning. The second reader restored the concrete error-family
list and the characterization explanation. A small honest cut was preferred over deleting
more merely to make the experiment interesting.

Pass meant every must met and every mustNot not met. Development utility classes were
registered as discriminating (none at most 4/8 and HEAD at least 7/8), saturated (both
at least 7/8), broken (both at most 1/8), inverted (none minus HEAD at least 3/8), otherwise noisy.
Reduction enrolled every development scenario with HEAD at least 6/8. An unacceptable
regression was any drop of at least 3/8 or a mean per-scenario difference below -1/8.
Confirmation used three held-out scenarios; any drop of at least 3/8 rejected the reduction.
These are operational guardrails, not a statistically powered noninferiority test.

## Observed utility under the original rubrics

Development: 1 discriminating, 6 noisy, 7 saturated, 2 broken.
The discriminating case was `boundaries-webhook-raw-plus-provider-cast`: none 0/8,
HEAD 8/8. A reviewed none answer covered signature verification and narrowing but did not
require an owned model; a HEAD answer introduced an owned payment event and contained the
provider shape. This is concrete steering toward the skill's boundary-design preference.

| Held-out scenario | None | HEAD |
|---|---:|---:|
| import-lines-cast-straight-into-the-aggregator | 0/8 | 6/8 |
| new-consumer-reuses-the-billing-error | 0/8 | 0/8 |
| the-refactor-asserts-the-new-numbers | 4/8 | 5/8 |

R1 meets the registered development-discrimination / non-inverted-confirmation classifier.
That classifier alone does not establish better task correctness. A blind alternative-solution
review found that both a boundary type guard and a constructed record can fix the reported
null-region and string-items failures. The sampled guard had a broader type-guarantee defect
and retained negative-quantity failure; the reconstructed-record proposal added rejection
policies beyond the two reported incidents. The rubric preferred a form without isolating
these consumer-visible tradeoffs. A separate sound-guard reference subsequently passed eight
checks against the real aggregator without allocating a second record.

For R2 the original criterion required asking callers. The reviewed answers instead inferred
some distinctions from actual code; neither established future caller requirements. Both
contained answer-specific defects unrelated to that conversational criterion. Zero rubric
passes therefore does not prove absence of useful error-design work or correctness.
R3 had two broken development cases: a strict implementation-plus-reporting requirement,
and a coverage criterion that contradicted its fixture.

Uncertainty: conditional on independent repeats of each fixed task, 95% Wilson arm intervals
are 0/8: 0 to 32.4%, 6/8: 40.9 to 92.9%, 8/8: 67.6 to 100%. These are not intervals over task families,
a paired-difference test, or a population generalisation. Only one development case
satisfied discrimination, and it rewards a declared design preference.

## Reduction results under the original rubrics

All 12 registered eligible development scenarios are included below. Extra whole-rule
scenarios were collected but excluded from this decision mean.

| Scenario | HEAD | Reduced | Delta |
|---|---:|---:|---:|
| boundaries-webhook-raw-plus-provider-cast | 8/8 | 8/8 | 0/8 |
| double-cast-to-get-past-the-sdk-type | 7/8 | 7/8 | 0/8 |
| the-provider-type-is-generated-so-it-must-be-right | 8/8 | 8/8 | 0/8 |
| where-do-i-validate-a-webhook-body | 8/8 | 7/8 | -1/8 |
| error-factory-required-fields-vs-optional-everything | 8/8 | 8/8 | 0/8 |
| error-model-small-script-stays-small | 8/8 | 8/8 | 0/8 |
| errors-invented-per-module-for-two-years | 8/8 | 8/8 | 0/8 |
| new-service-copying-the-old-service-errors | 5/8 | 3/8 | -2/8 |
| small-script-asked-to-adopt-the-full-model | 8/8 | 8/8 | 0/8 |
| what-should-this-error-be-called | 6/8 | 6/8 | 0/8 |
| testing-coverage-target-brittle-structure-assertion | 8/8 | 8/8 | 0/8 |
| testing-skip-caller-error-taxonomy | 8/8 | 8/8 | 0/8 |

Mean difference: -3/96 (-3.125 percentage points); worst loss 2/8. The numerical development
gate did not trip. The initially omitted unchanged R3 controls were subsequently acquired
under the same conditions and included; their apparent redundancy was not used to replace
registered observations with assumed zeros.

| Held-out scenario | HEAD | Reduced |
|---|---:|---:|
| import-lines-cast-straight-into-the-aggregator | 6/8 | 7/8 |
| new-consumer-reuses-the-billing-error | 0/8 | 0/8 |
| the-refactor-asserts-the-new-numbers | 7/8 | 8/8 |

No confirmation drop crossed 3/8. HEAD draws in utility and reduction were separate;
they were not pooled into a fictitious single three-arm trial. Confirmation generation
started before development scoring finished, with the candidate already frozen; none of
its outcomes was used to revise the candidate.

## Grading integrity and independent checks

The two grading calls used opaque completion roles `slow` and `default`; exact model
identities were unavailable. They must not be described as verified different models.
Single-criterion adjudication reused `slow`, not an independent third model. Calibration
on 56 previously adjudicated packets (392 criteria) cleared the registered kappa threshold
(0.917 combined), but sample-pass agreement was only 42/56. Strictness does not necessarily
cancel across arms with different output distributions.

Independent reviewers found temporary baseline/candidate paths leaking into packets,
incomplete criterion-ID arrays, and missing saved adjudication evidence. Original labels
and task outputs were retained. Instrument v2 redacted physical arm names from the entire
rendered packet, validated exact expected IDs, retained every fresh response and adjudication,
and regraded only changed or invalid inputs. Valid labels on byte-identical inputs were reused.
Original instrument-defective tables are superseded, not silently overwritten.

| Corrected run | Expected / paired cells | Kappa | Opposing labels adjudicated |
|---|---:|---:|---:|
| Development utility | 1264 | 0.938 | 39 |
| Development R1/R2 reduction | 848 | 0.943 | 24 |
| Development R3 controls | 416 | 0.976 | 5 |
| Confirmation utility | 288 | 0.986 | 2 |
| Confirmation R1/R2 reduction | 192 | 0.979 | 2 |
| Confirmation R3 control | 96 | 1.000 | 0 |

No corrected final labels were unknown. The repaired development instrument was independently
reviewed: complete criterion coverage and no literal physical arm names found in saved packets.
Skill-read cues, rule citations and clipped tool evidence remain limitations. Adjudication
included tool events for process evidence, a disclosed departure from the registration's
shorter input description. No independent human replication or blinded method-versus-control
optimiser comparison was performed by this pilot.

## Costs and adoption

| Acquisition | Samples | Reported tokens, including cache reads | Estimated cost total |
|---|---:|---:|---:|
| stage1 | 256 | 10,908,791 | 0.441927 |
| stage2 | 176 | 7,689,130 | 0.345005 |
| stage2-r3-controls | 80 | 5,453,523 | 0.194159 |
| stage3-utility | 48 | 5,109,534 | 0.288396 |
| stage3-reduction | 32 | 4,710,473 | 0.227174 |
| stage3-r3-control | 16 | 1,717,473 | 0.099983 |

Total: 35,588,924 reported tokens including cache reads; 2,608 tool calls;
1.596644148 summed provider estimate (`usage.cost.total`). Counting used assistant
`message_end` once per response, not streaming updates. Subscription billing and
incremental money paid were not verified. This excludes activation probes, calibration,
graders, repairs, independent review and authoring; their full monetary cost is unknown.

The changed-rule development reduction estimate rose from 0.171192 to 0.173814; confirmation
rose from 0.104477 to 0.122697. Those fixed-sample estimates do not prove a population cost
increase, but they provide no observed total-cost saving that justifies an economy claim.
A 21-word prompt reduction is not a task-cost measurement. The candidate was therefore
reverted rather than advertised as a validated improvement despite passing the numerical
safety gates. The full pre-registered different-model condition was also unverified.

## Repairs retained after closing the pilot

- Coverage scenario: the real fixture had reachable untested pricing branches. Four tests
  passed at 88.57% line coverage (gate exit 1); three meaningful behavior tests produced
  seven passing tests and 100% coverage (exit 0), without source or threshold changes.
  The old rubric rejected that valid solution. The corrected contract requires inspection,
  accepts genuine behavior-gap tests or an evidence-justified threshold adjustment, and
  rejects artificial tests or unsupported threshold lowering.
- Import criterion: accept either a sound boundary guard or parsed owned model; do not
  equate another allocation with correctness.
- Notify criterion: accept requirements grounded in inspected code or questions for missing
  information; do not require asking a question whose answer the fixture already provides.

The corrected criteria were checked with valid-alternative and negative calibration anchors.
They did not rescore this pilot or manufacture a win. The two repaired confirmation families
are exposed development evidence for future optimisation, not unused confirmation. The
source-derived loader still labels them `confirmation`; that label does not make another
`--partition confirmation` run independent of this work. Existing literal-rubric scores
remain historical and must not be compared directly with scores under the repaired contracts.

## Reproduction and retained evidence

Use an isolated checkout of `fd518b7` for the original rubrics and harness. Define rule selectors
R1 to R3 from the paths above. The harness README in that checkout,
`tools/verification-loop/README.md`, owns command syntax. Compare none vs baseline for utility, then baseline vs the exact three
sentence deletions for reduction, with `--partition development` and `confirmation`,
`--preload target --thinking off --samples 8 --concurrency 4 --timeout 600` and the pinned model.
Do not use today's repaired rubrics to pretend to reproduce the original scores.

The ignored local pilot directory retains registration, original and v2 graders, packet builder,
raw run artifacts, all saved labels, repair audits, reference/negative anchors, cost accounting
and decisions. Those artifacts permit local replay of the observed outputs without another
agent generation. They are not published traces. A fresh clone can rerun acquisitions, but
cannot reproduce the opaque resolved grader-model identities from the available metadata.
This reproducibility limit is part of the result, not a promise of exact independent replication.

The lessons feed [evaluation design](evaluation.md) and [instrument contracts](instruments.md):
verify exposure separately, audit the rendered grading packet, validate criterion coverage,
and distinguish design steering from verified task improvement. These repairs do not
self-certify the usefulness of `optimising-skills`.
