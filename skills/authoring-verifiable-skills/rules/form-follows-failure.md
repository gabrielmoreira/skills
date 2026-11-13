---
id: authoring-verifiable-skills.form-follows-failure
owner: authoring-verifiable-skills
canonical: true
severity: default
references: [positive-instruction wording micro-test at five runs per wording, rebuttal cut measured under pressure, superpowers writing-skills v7.0.1]
---

# Form Follows Failure

Decision: **Guidance takes the form the failure observed without it calls for: a prohibition for a rule skipped under pressure, a recipe for output of the wrong shape, a slot for an omitted field, a condition for context-dependent behaviour.** Wording strength and position belong to `rules/order-and-strength.md`.

Use when:
- **Guidance is about to be added** to fix something an agent did.
- **A `don't` keeps being routed around**, and output still comes back the wrong shape.
- **An exception clause rides on an unconditional rule**, and the exempt material still bleeds through.
- **Excuse rows or red flags are being written** with no run behind them.

Do:
- **Name the failure, seen in a run, before choosing the form.**

| Observed without the guidance | Write |
| --- | --- |
| knows the rule, skips it under pressure | a prohibition with its boundary, plus each excuse a run produced and a direct answer |
| right intent, wrong output shape | a recipe naming the parts and their order |
| right artifact, one field omitted | a slot in the template the agent fills |
| right behaviour depends on context | a condition the reader can inspect |

- **Write a red flag as the thought before the slip, then the action.** A recap of the rule is not a red flag.
- **Fold a rebuttal into the row it answers** rather than deleting it as repetition.

Avoid:
- **A prohibition to fix output shape.** At five runs per wording, `don't restate the brief` left 4.4 restated values against 3.6 with no guidance; a five-part recipe left 3.0, with no variance.
- **An exemption appended to a recipe.** In the same test one nuance clause pushed it back to 3.8, noisy. Restructure it into a condition.
- **Excuse rows the author invented.** A row answers an excuse a run produced, or it guards nothing.
- **Cutting an argument because it reads as restatement.** Reducing five rebuttals to bare rows dropped pressured compliance from 8 in 10 to 5 in 10 while triggering stayed 5 of 5. Measure such a cut with `optimising-skills`.

Exceptions:
- **A discrete rule with no competing incentive MAY stay a plain prohibition.** A ban on rerunning a passing test held 0 violations in 5, against 3 in 5 without it.

Example (one instance, not the set):

```md
Before: Don't restate the brief in the dispatch.
After:  The dispatch holds: (1) the goal, (2) the path to the brief,
        (3) the files to read first, (4) the report shape, (5) the length cap.
```

Verify:
- **Name the run that showed each failure** and the table row it fell into.
- **Read every `don't` that shapes output** and ask whether a recipe would state what the output is.
- **Trace every excuse row to a recorded run.**
