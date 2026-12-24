# Refining Skills

How a rule earns its place, how a scenario proves it, and what to measure before
believing either. The numbers are kept so a later reader can tell whether a claim
still holds. Why the skills have their shape is in
[how-this-is-built.md](how-this-is-built.md).

## 1. What a rule must carry

A rule that only states a decision leaves the reader to supply the hard parts.

| Component                        | The question it answers                         | Measured on 44 rules, before refinement |
| -------------------------------- | ----------------------------------------------- | --------------------------------------- |
| **Smell**                        | what would I see in the file?                   | 44 of 44                                |
| **Consequence**                  | what does it cost when I see it?                | 3 of 44                                 |
| **Technique with its condition** | what do I do, and when does that stop applying? | 10 of 44                                |
| all three                        |                                                 | 1 of 44                                 |

**Consequence is what turns a smell into an argument.** A bare prohibition is a
preference; the same line with its cost is a finding someone can act on or
dispute.

```md
Avoid:

- **A thin wrapper that renames an existing call.** <- preference
- **Ceremony without a seam.** `new` where a function reads <- finding
  as well, so the caller pays construction for a boundary
  that is not there.
```

**A technique ladder answers "improve this".** An open-ended request has no
answer unless the rule supplies a way to measure what is wrong and a named move
that addresses it. `abstraction-and-local-reasoning` is the model to copy: four
escalating techniques, stop at the first that works.

## 2. Naming, and when not to

**A name the industry already uses is the cheapest compression available.** Two
words reach knowledge the reader already carries: Primitive Obsession, Shotgun
Surgery, Parse Don't Validate, Make Illegal States Unrepresentable.

- **Use the name in the bullet, not only in `references:`.** Frontmatter is where
  the model does not act on it.
- **Never force one.** A borrowed label that nearly fits teaches a false
  classification. Where nothing fits, write a plain expression of our own that
  does not pretend to be canon: _Ceremony without a seam_.

## 3. Writing a prompt that measures something

**A prompt that narrates the problem has already solved it.**

> _"Three modules each define their own error for the same upstream timeout,
> with different names and different fields."_

Nobody types that. Whoever wrote the sentence did the analysis, and the agent
only has to agree.

- **What people type is short and points at code.** Fix this. Review before I
  raise it. Why is this slow. Make this easier to test.
- **Short prompts need files.** The runner copies `evals/fixtures/<fixture>/`
  into a throwaway workspace before the agent sees it. A question the fixture
  cannot stage has no answer to grade.
- **The strongest positive is a request that is not about the rule.** Ask for a
  feature; leave the defect in the file.
- **Grade the open-ended one on counted, located observations**, and fail it for
  design advice that would fit any file.
- **Draw scenarios from real code, not imagination.** Across 1285 TypeScript
  files of one long-lived service there were 2 empty catches and 229 `as any`.
  The swallow that matters is the catch that logs a line and returns a stand-in,
  which no reviewer flags because it looks like care.

## 4. The four biases

| Bias                     | What it looks like                      | What it costs                                       |
| ------------------------ | --------------------------------------- | --------------------------------------------------- |
| **Shared vocabulary**    | the prompt repeats the gate row's words | measures word overlap, not the gate                 |
| **Narrated finding**     | the prompt states the diagnosis         | measures assent                                     |
| **Teaching to the test** | scenarios written with the rule open    | the rule and its test share one author's blind spot |
| **Absent control**       | no without-arm                          | a high pass rate the agent would reach anyway       |

**A held-out half does not fix the third.** It controls the rule overfitting to
the scenarios; a half written by the same process carries the same blind spot.
What addresses it is a grader whose job includes attacking the assertions, and a
blind comparison.

## 5. What to measure, and the bar

**The unit of judgement is the family, not the sample.** A family is one problem
asked several ways. Samples of one scenario are correlated: they share the task,
the fixture, and the model's habits on both. Pooling them across scenarios and
treating the pool as independent draws makes a result look more certain than it
is. So the effect of a rule is the paired difference per family, and the
uncertainty comes from how much that difference varies between families.

**The metric is the gap, never the rate with the skill loaded.** A rule at 90%
that also reaches 90% without is worth nothing.

**Wilson non-overlap is a screen, not a verdict.** The with-arm's Wilson lower
bound clearing the without-arm's upper bound is a quick way to see which
scenarios move at all. A pooled interval is still a descriptor: it treats samples
of one scenario as independent, which they are not. Read per scenario, it still
says something useful:

| Samples per arm | Result             | Screen reading     |
| --------------- | ------------------ | ------------------ |
| 3               | 3/3 against 0/3    | **UNSTABLE**       |
| 9               | 9/9 against 0/9    | moves              |
| 9               | 8/9 against 2/9    | moves, at the edge |
| 9               | 7/9 against 3/9    | UNSTABLE           |
| 27              | 21/27 against 6/27 | moves              |
| 9               | 6/9 against 6/9    | does not move      |

Read the first row twice. **A perfect score on one scenario is not a result.**
Three runs of unchanged text once scored one scenario 0 of 3, then 2 of 3, then
1 of 3, with nothing between them but sampling.

**A verdict needs a margin set in advance, guardrails, and families it was not
chosen on.** Three stages, each with its own job:

| Stage        | Samples per arm per scenario | Job                                                           | Decides                    |
| ------------ | ---------------------------- | ------------------------------------------------------------- | -------------------------- |
| Screen       | 4                            | nominate rules that move; find saturated and broken scenarios | nothing                    |
| Development  | 8                            | choose and freeze a candidate                                 | a development verdict only |
| Confirmation | 8                            | families unused while choosing, frozen candidate              | within the tested scope    |

Before a change is compared, write down the target families, the guardrail
families, the mechanism, the predicted effect and cost, and the result that would
refute it. Keep the change only when the primary effect on the targets is at
least +0.10, no guardrail family drops by 3/8 or more, and the cost per
successful task does not rise more than 10% (a larger effect can pay for more).
Confirmation must clear the same margin on its own. A same-sign effect below it is
reported as inconclusive at the margin, never as a confirmed gain.

**To detect a smaller effect, add families, not samples.** More samples of the
same scenarios shrink the noise of those scenarios and nothing else. Adding
samples after seeing a result, to push it over the bar, is the one move that
makes the bar meaningless.

**A confirmation scenario is spent once its criteria or transcripts are read
while editing.** After that it is development data, and the edit needs a fresh
one.

## 6. What leaks into a run

A measurement inherits the environment unless it is stopped. `vloop` builds a
throwaway profile for each run; each item below was found in a recorded run, not
by reading config.

- **The instruction file.** A personal `AGENTS.md` already names these skills, so
  loading it measures the instructions. With it loaded the agent recites the
  routing table; without it, it says it has no skills.
- **Tool sources.** A first isolated run still mounted fifteen MCP tools from the
  user's environment and behaved differently.
- **Model roles.** Pinning the model pins the main loop only. A scenario that
  delegates runs its subagent on whatever the `task` role names. Pin every role.
- **Provider fallback.** Right for work, wrong for measurement: the run reports a
  model it did not use.
- **The installed copy.** Skills load from the working tree, so a run measures
  what was just edited.
- **The home folder and the environment.** Samples opened `~` and could run
  `env`. Each run now gets a scratch home with one provider's login, and a short
  list of variables instead of the parent's.
- **Not stopped yet: absolute paths.** Samples are not sandboxed. An agent that
  names a path outside its workspace can still read it, including installed
  skills, and some have.

**Prove isolation from evidence, not from config.** The decisive check was a rule
that existed in the repository and not in the installed copy: the recording cited
it twelve times.

## 7. What the instruments got wrong

**A measurement existing is not evidence that it is right.** Each of these was
found by reading output, not by a check. Most come from scripts since retired;
the lessons outlived them.

- **A denominator smaller than the set.** A runner discovered 17 of 79 scenarios
  for the largest skill, and the headline `60% against 0%` stood on 15 scenarios
  of 373, all from one skill. Report coverage and age beside every rate.
- **A skip list nobody subtracts.** The runner named every scenario it declined
  to grade, on every run, and eighteen of one skill's twenty positives were
  dropped in plain sight.
- **A number that is clean beyond belief.** Nine topics reported zero bias
  because the comparison never matched and counted every miss as a pass.
- **Two denominators in one row.** A count from `samples - lost` beside a verdict
  from `samples` published `0/0` next to FAIL.
- **A check that passes for the wrong reason.** A gate row containing `||` was
  cut by a naive cell split, so the rows most worth measuring were invisible.
- **A metric gets gamed by the rewrite it scores.** A bold-led paragraph starts
  with an asterisk, so a filter skipping list markers scored it as zero prose.
- **Truncation is never uniform.** A run cut short loses whatever ran last.
  Positives run first, with both arms of a scenario adjacent.
- **A child process needs a deadline on your side.** Ten workers once sat on a
  silent model for fourteen hours. Kill, record a lost sample, and stop when the
  provider is spent rather than manufacturing failures.
- **Asking a model whether more context would have helped measures assent.** Run
  it instead (below).
- **A failing check must say which file, what was compared, and what was
  expected.** `bullets+rows is 31, needs at least 33 (11 rules x 3)`.
- **Price a model on your traffic.** Across 541 of our own turns, cache reads
  outweighed input twenty-two to one, so the column nobody quotes was most of
  the bill.

**When an eval and an invariant disagree, the eval wins.** Scenarios test
behaviour; invariants test form. What a run establishes can often be promoted
into a free check, so the paid measurement is not repeated.

## 8. Two findings worth keeping

**Reading every rule changed nothing.** The same six scenarios ran normally and
with one extra line, _read every rule file in the skill you are using_:

|                                | routed | every rule |
| ------------------------------ | ------ | ---------- |
| wrote a test                   | 13/18  | 12/18      |
| test before the implementation | 10/18  | 9/18       |
| rule files read                | 3.8    | 13.8       |
| turns                          | 10.4   | 13.4       |
| cost                           | $1.68  | $2.50      |

Rule reads more than tripled, cost rose by half, and no outcome improved.

**An empty workspace measures nothing about the rules.** Three arms (no skill,
rules a hop away, rules inlined) scored 45%, 49% and 45%. Crossed item by item,
51% of the criteria were met by no arm, because they asked for a written
standard, a pipeline, or a history the workspace did not contain. Traversal and
cost figures survive that. Every claim about whether guidance improves an answer
does not.

**Findings live here, not in the skill.** A skill carries the decision that came
out of a measurement and nothing else. A run count inside it dates the file and
invites the reader to weigh evidence instead of following the rule.

## 9. The order of work

**Coverage first.** Without scenarios there is nothing to tell whether an edit
helped, hurt, or did nothing.

1. **Scenarios and fixtures**, in families, with some held out for confirmation.
2. **Measure the current text** against them. This is the line everything after
   is compared to.
3. **Then adjust**: consequence and technique into the rules, names into the
   bullets, each change registered with its prediction and compared as in
   section 5.
4. **Shorten last**, and only with scenarios that can show the shorter text still
   works. Shortening is parked until then; the plan is a local note, not part of
   this repository.

Measuring before step one produces a number for a set that is about to change.
Editing before step two produces a change nobody can defend.
