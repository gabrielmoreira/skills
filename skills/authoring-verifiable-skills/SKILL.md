---
name: authoring-verifiable-skills
description: >-
  Use when a skill is being written, split, renamed, or repaired: a description
  that never fires or fires on everything, an index that makes the agent open
  every rule or the wrong one, a rule holding two decisions, steps a skill skips
  or runs out of order, every line marked MUST, a page too dense to read in one
  pass, a name that will not settle, or checks and scores about a skill that
  nobody has watched fail. Use when the user says "write a skill", "this skill
  never triggers", "split this skill", "standardise these skills", or "how do I
  check this skill". Not for product documentation, or for deciding whether a
  task needs a skill at all.
---

# Authoring Verifiable Skills

**Core principle.** A skill that does not activate does nothing, and a skill nobody has watched fail proves nothing. Changing one that already exists, against evidence that it underperforms, belongs to `optimising-skills`.

- **Those two failures are silent.** Both look exactly like a skill that works.
- **The weight sits in *the activation surface* and *the gate*.** Everything after them improves a skill that is already being reached.
- **You opened this in the middle of something.** This is how to do that work, not a replacement for it. Name what you were doing before you start, and return to it when this is done.

## Read the rule whose signal is in front of you

**This table is a gate, not a checklist.** Match the left column against what you are about to write or repair.

- **One rule per row.** Enter at the matched row.
- **An axis whose signal is absent is reported as not-applicable**, naming the signal that would have triggered it.
- **Read both rules where the work matches two rows.** Reading is the cheap half.
- **An index whose default is "read them all" is a table of contents with extra steps.**
- **Read every row, then act on the matches, hardest to undo first.** Reading a row costs nothing; the row you skipped is where the coverage went.

| If you see... | Read |
| --- | --- |
| a new skill, or one that never fires, fires on everything, or loses to a neighbour; a description being edited, or one carrying a colon or a quote | `rules/activation-surface.md` |
| an index routing concepts rather than what an agent can see, a skill with no gate at all, every run opening every rule, two rows that fire on the same evidence, or a skill being split | `rules/gate-not-checklist.md` |
| a rule carrying two decisions, missing a mandated block, over its word budget, or restating another rule | `rules/one-rule-one-decision.md` |
| guidance about to be added to fix something an agent did: a `don't` routed around, a field left out, an excuse table no run produced | `rules/form-follows-failure.md` |
| a wall of prose, a paragraph that is really a list, a file that cannot be skimmed, or a file being compressed | `rules/readable-in-one-pass.md` |
| a check suite that has never been watched fail, a skill with no scenarios, or frontmatter being edited | `rules/prove-it-with-checks.md` |
| a tool returning a number rather than a verdict, a number about to enter a report or a decision, or a rate that moved while its subject did not change | `rules/prove-a-measure.md` |
| a file ordered by the sequence the author thought of things, or every line marked MUST | `rules/order-and-strength.md` |
| a name that will not come, or one colliding with skills already installed | `rules/name-and-scope.md` |
| a skill whose work has phases and no way to say which one it is in; a skill about stopping with no way to declare a stop; a rule saying `not yet` to something a reader would otherwise do now | `rules/states-carry-licenses.md` |
| a path, a URL, a vendor, or a package manager written into instruction prose; a skill moving to another repository | `rules/portable-by-default.md` |

**Discriminators.**

- **Activation against name.** Activation owns whether the skill is reached. Name owns whether it is distinguishable once it is.
- **Gate against one-rule.** The gate owns which file opens. One-rule owns what is inside it.
- **Readable against order.** Readable owns the shape of a line. Order owns which line comes first.
- **Form against order.** Form owns whether guidance is a prohibition, a recipe, a slot, or a condition. Order owns how strongly it is worded and where it sits.

**Default stance.**

- **Fix the activation surface first.** A skill that never fires does nothing, and that failure is silent.
- **Route on what an agent can see in the work**, never on a concept it would need to already know.
- **Never call a check good until you have watched it fail** for its own reason.

## What every skill is made of

- **`SKILL.md`** carries the frontmatter, the core principle, and the gate.
- **`rules/<name>.md`** carries one decision each, in five blocks.
  - `Decision:` what to choose, in one sentence.
  - `Use when:` the conditions, stated as things you can see.
  - `Do:` the choice.
  - `Avoid:` the failure it prevents.
  - `Verify:` the check that can come back negative.
- **`evals/manifest.ts`** lists the scenario files beside it: activation scenarios, positive and negative, and the behaviour scenarios held out for confirmation.

**Three shapes are legal, and the checker knows all three.**

- **Routed.** An entry file plus `rules/`, one rule per gate row. The default.
- **Flat.** An entry file alone, for a skill with a single topic and no routing to do.
- **Multi-topic.** An entry routing to topic directories, each of them routed. The one case where a separate `INDEX.md` earns its hop.

**The budgets, all reported by the checker.**

- **A rule.** Under 450 words of prose, under 600 read, at most 70 prose lines. The checker hardcodes two exemptions, this skill's own rules at 520 and 690 and `evidence-backed-review` at 1050 and 1100: debts, not precedents.
- **An entry.** Under 160 prose lines, and at least as many gate rows as it has rules.
- **A description.** Near 500 characters, 700 at the ceiling.

## Prove it before you believe it

From a checkout of this collection; an installed copy of the skill does not carry the tool:

```bash
bun tools/verification-loop/vloop.ts lint skill:<name>
bun tools/verification-loop/vloop.ts verify skill:<name>
```

`lint` checks the current static skill/eval predicates; `verify` additionally
validates contracts. Neither mutates the skill or proves that its instructions
change agent behavior. Judge those claims with a paired phase-6 comparison and
inspect its separate completion and quality evidence.

- **A green suite proves nothing until a broken skill fails it for the right reason.**
- **Report a missing scenario suite as UNPROVEN, never as passing.**
- **Read the output before believing the number.** A metric written to score a rewrite gets gamed by that rewrite.

## Do not skip this when

- **The skill is small.** A small skill with a broken description is invisible, same as a large one.
- **You are only renaming it.** The name is half the activation surface.
- **The wording is already fine.** Wording was never the thing that failed; shape and routing were.
- **You are copying an existing skill.** That is how a defect gets a second home.

## Routing

- **The table above selects the rule.** Read it in full, and say which one you opened, in one line.
- **A direct instruction from the user outranks anything here.**
- **Whether a task needs a skill at all is not decided here.** This skill owns writing one once that is settled.
- **A skill that exists and underperforms belongs to `optimising-skills`.** Structure is repaired here on reading; behaviour is changed there, as an experiment with a prediction written first.
