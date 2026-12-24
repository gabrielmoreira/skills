---
name: test-first-by-evidence
description: >-
  Use when implementing a feature or a bugfix, when a test was written after the
  code, when a test passes the first time it runs, or when the user says "write
  tests for this", "add coverage", or "TDD this", including a request to raise a
  coverage number, which this skill answers with the untested behaviour rather
  than lines executed. A test nobody watched fail proves nothing. Not for judging
  tests inside a change under review or for choosing a test framework.
---

# Test First by Evidence

**Core principle.** A test you did not watch fail proves nothing. It might test the wrong thing, and you would never know.

- **Keep hypotheses and proof separate.** Debugging may use recorded incidents and controlled experiments before a local occurrence. Implementation starts from a test that exposes the relevant defect or missing behaviour, not necessarily the whole incident.
- **The weight sits in *Watch it fail*.** Everything else is what to do once the red is real.
- **You opened this in the middle of something.** This is how to do that work, not a replacement for it. Name what you were doing before you start, and return to it when this is done.

## The law

```
NO CHANGE IN BEHAVIOUR WITHOUT A TEST YOU WATCHED FAIL
```

- **Tests are what let a codebase take change in volume.** Agents now change code faster than anyone reads it, so the suite is what notices that one change broke another. Fast unit tests also make the next feature cheaper to add.
- **A bug fix leaves a regression test whenever one can run.** That test is where the project keeps what the bug taught. Without it, a later rewrite brings the bug back and nobody knows it was solved before.
- **Code written before its test is unproven**, and gets re-derived from a red rather than wrapped in a test that passes immediately.
- **Make it recoverable before removing anything.** Discarding work the human has not agreed to discard is not yours to do: with hours of their code, say what a test written now would prove and ask before writing one.
- **A test that passes the first time you run it is not a test yet.** It describes what the code already does.
- **A test that errors is not a red.** An error is a broken test; a failure is a working test with nothing to satisfy it.

## Establish before the first test

- **Never ask what the repository answers.** Three things settle the setup, and it holds all three.
  - The command this project already uses to run tests.
  - Where its tests live, and what a neighbouring test looks like.
  - The runner, so the failure output means something to you.
- **Read one nearby test before writing yours.** Style is local, and a test that fights the local style is a second convention.

## Which rules to read

Scan every row against the change. Open only the matching rules; if both test placement and test honesty are at issue, read both. Address the hardest-to-undo decision first, then follow the red-green-refactor cycle in order.

| If you see... | Read |
| --- | --- |
| **a test about to be written**, or one that passed on its first run | `rules/watch-it-fail.md` |
| **a red you trust** and code to write against it | `rules/smallest-green.md` |
| **no obvious place for the test**, or a choice between unit, integration, and end to end | `rules/where-the-test-goes.md` |
| **mocks, fixtures, or assertions on calls** rather than on results, or a suite that supplies its own copy of the thing under test | `rules/tests-that-cannot-lie.md` |
| **implementation that already exists** with no test behind it | `rules/code-written-first.md` |
| **a bug report, a stack trace, or a regression** | `rules/bug-fix-starts-red.md` |
| **a test that is hard to write, or needs everything mocked** | `rules/hard-to-test-is-a-signal.md` |

**Discriminators.**

- **Watch it fail against code written first.** The first owns the normal path. The second owns the recovery when the order was already broken.
- **Where it goes against what makes it honest.** Placement decides which seam. Honesty decides what it asserts once it is there.
- **Bug fix against watch it fail.** A bug fix starts from a red that reproduces a defect. The general case starts from a red that describes a wish.

**Default stance.**

- **Write the test, run it, and watch it fail before writing any implementation.**
- **Then write the least code that passes**, and run the whole suite.
- **Never claim a phase you have not observed.** A predicted failure is not a red.

## Say which phase you are in

**You MUST know it before each step, and report it when it changes, in plain words.** Each phase licenses only what it names. The codes are for this page. The reader has never seen them, so write "the new test failed as expected", not `tdd/RED`.

| Phase | Means | Licenses |
| --- | --- | --- |
| `tdd/NO-TEST` | nothing written yet | writing one test, nothing else |
| `tdd/RED` | the test ran and failed for the stated reason | implementation |
| `tdd/GREEN` | the test passes and so does everything else | refactoring |
| `tdd/REFACTORED` | duplication and names cleaned, still green | the next test |
| `tdd/WAIVED` | a reason from *When a lighter path is right* holds, and you named it | the change, and the check that would show it wrong |

- **Skipping a phase without saying so is the failure this skill exists to prevent.** `tdd/WAIVED`, with its reason, is the only way around `tdd/RED`.
- **`tdd/RED` requires a run you performed.** Not a prediction that it would fail.
- **`tdd/GREEN` includes the rest of the suite.** One new green and three new reds is not green.
- **A report of `tdd/GREEN` carries the red it came from.** Quote the failing line you saw before the change. A green with no red beside it reads as a test nobody watched fail.

## Do not skip this when

- **The change is one line.** A one-line change to the wrong line is still wrong. Size is not the question; whether behaviour changes is.
- **The code is too simple to break.** Simple code breaks. The test costs thirty seconds.
- **You already tested it by hand.** Manual testing leaves no record and does not re-run.
- **You will add tests after.** Tests written after pass immediately, which proves nothing about whether they can catch anything.
- **You are only exploring.** Then say so, and decide what the probe was worth. Discard it when the value was the knowledge, since the question has been answered and rewriting under a test is cheap. Harvest it when the value was a working path through a hostile integration that is expensive to rederive. Either way the code may survive and its unproven status may not: what ships, ships from a red you watched.

## When a lighter path is right

**There are tests and tests, and two things let you leave one out.** Name which one holds, in one line.

- **The user asked for it.** No test, or the test later, said explicitly and about this work. Do it without arguing and without adding one anyway. Say which behaviour is left unprotected. For a bug, name the regression test that is owed and the input it needs.
- **A test here could not catch a mistake.** Wording, a comment, formatting, a rename the tools check, a value the test could only repeat, a move an existing test already covers. To decide, ask what a later change could break here without anyone noticing. If something, write the test, at the fastest seam that sees it. If nothing, a test is upkeep that protects nothing, and leaving it out is the better decision. Run the check that does see the change, and say which.
- **A condition, a limit, money, a date, a permission, or the shape of data is behaviour at any size.**
- **Your own hurry, or the change looking obvious, is neither reason.** In doubt, write the test.

## Routing

- **The table above selects the rule.** Read a selected rule in full, and say which one you opened, in one line.
- **Judging tests inside a change under review belongs to a review of the diff**, not here.
- **Choosing a framework is a project decision**, not this skill's.
- **Green is not finished.** Leave the tree in a state that could be committed without further thought, and say how you would slice it. The slicing is decided while the work happens, since deciding at the end produces one large commit.
- **Once it is green it is a change, not an intention.** Hand the diff to a review rather than judging your own work here.
- **A direct instruction from the user outranks anything here.**
