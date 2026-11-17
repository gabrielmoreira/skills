---
id: test-first-by-evidence.code-written-first
owner: test-first-by-evidence
canonical: true
severity: default
references: [Characterization tests (Feathers), Test-Driven Development (Beck)]
---

# Code Written First

Decision: **Implementation written before its test is unproven, so re-derive it from a red rather than writing a test that passes on the first run.** The normal path belongs to `rules/watch-it-fail.md`.

Use when:
- **Code was written before its test**, in this session or an earlier one.
- **A test is being added behind code that already works.**
- **You inherited untested code** and are about to change it.

Do:
- **Say plainly what a test written against finished code proves.** It passes immediately, never having shown it can fail, and may assert what the code does rather than what it should.
- **Make the work recoverable before removing anything.** Commit it, or park it on a scratch branch, then take it out of the working tree. A deletion you can undo is a technique; one you cannot is a loss.
- **Re-derive from the red once it is safe.** Write the test, watch it fail, implement again. The second version usually differs, because the test asked for behaviour rather than describing what you wrote.
- **Ask before discarding more than trivial work, or writing its suite.** Minutes of code you remember are yours to redo. Hours are the human's call: say both paths, re-derive or pin, and wait.
- **Answer the sunk time directly.** It is spent either way; what remains is whether the tests were ever seen to fail.
- **Pin inherited code instead, never discard it.** Nobody has established what depends on it. Write a test that captures what it does today, watch it pass, and label it description, not decision.
- **Say which of the two you are doing**, so a reader knows whether a test states intent or history.

Avoid:
- **Deleting uncommitted work on your own authority.** That decision belongs to the human, per `keep-git-work-recoverable/rules/removing-work.md`.
- **Opening the parked copy before the new implementation is green.** You will adapt it, which is testing after with extra steps.
- **Presenting a first-run pass as coverage.** Nothing was demonstrated.
- **Calling a characterization test a specification.** It records behaviour, including the parts that are wrong.
- **Rewriting inherited code to make it testable** before anything pins what it currently does.

Exceptions:
- **A throwaway spike is dropped whole**, with its findings reported; harvested code stays unproven.
- **Generated code is exempt**, since nothing about it was authored.

Example (one instance, not the set):

```txt
Wrote a parser this afternoon. No test behind it.

Weakest:  write a test now, watch it pass, call it covered.
          It passed because the code is already there.

First:    its author's afternoon, so say the two paths below and let them choose.

Safe:     commit the parser to a scratch branch, so nothing is at risk,
          and remove it from the working tree. Leave it closed.
          Write the test, watch it fail, implement again.
          Only once that is green, compare the two.
          The difference is what the test found.

Inherited instead: pin the behaviour, label it characterization,
          and change the code only once the pin is green.
```

Verify:
- **Check every test in this change has a red run behind it**, or is labelled as characterization.
- **Check nothing was discarded that the human did not agree to discard.**
- **Check a characterization test says what it pins and when it is revisited.**
