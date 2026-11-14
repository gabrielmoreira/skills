---
name: using-gabrielmoreira-skills
description: >-
  Use at the start of every top-level session, before any other skill, and
  again after a compaction, model change, resume, or handoff. Not for a
  subagent dispatched with a bounded task: its brief already carries the
  routing, and it skips this file unless it writes files or commits. Holds
  one person's decisions rather than a recommendation: where generated files
  go, which skill wins when two match, which borrowed collections are
  trusted, where the ceremony is not wanted, and what the portable skills
  leave open. Not a summary of the other skills, and not a substitute for
  reading the one that matched.
---

# Using Gabriel Moreira's Skills

**Core principle.** The other skills say how to do the work. This one says how *I* want it done, and it is the only file here that is allowed to be opinionated.

- **Dispatched as a subagent with a bounded task? Do the task.** Skip this file, except two sections when the task writes a file or a commit: *Where generated files go* and *What must not leave this machine*. Open a skill from the table only when the brief names it.
- **Nothing here is a recommendation.** It is one person's configuration, named after him so nobody mistakes it for advice.
- **The skill that matched still owns its subject.** This resolves what that skill left open, and never overrides it.
- **You opened this in the middle of something.** This is how to do that work, not a replacement for it. Name what you were doing before you start, and return to it when this is done.

## How the work actually runs here

**Assume a long, interrupted session, because that is what the record says.** Boundaries are frequent rather than exceptional here, and what fills the context is probing rather than conversation.

- **Requests arrive before the previous one closes.** That is how I work, not a lapse to apologise for. Classify the new one and carry on.
- **Two disciplines are therefore not optional here.** Bounding a probe before it runs long, and keeping what settled so a boundary costs less. `bound-the-unknown` and `keep-the-thread-across-boundaries` own them.
- **Measure before arguing, and say the age of the number.** A measurement six days old that predates the change under discussion is not evidence about it.
- **Prefer optimising what exists to adding something new.** A second way to do something already done here is the expensive case.

## Routing the work

**Match the work to a row and open that skill.** Then come back here only for what the matched skill left open. Measured across 57 recorded runs: this file was opened in all 57 and first in 56. Whether it then routes to the right one is a separate number, and lower.

| When the work is | Open |
| --- | --- |
| a change to judge before it lands: a branch, a pull request, a diff against a base point, or uncommitted work | `evidence-backed-review` |
| something failing, flaky, hanging, or newly slow, with the cause not yet established | `debugging-by-evidence` |
| a feature or bugfix about to be implemented, or a test written after the code | `test-first-by-evidence` |
| a tool, runtime, install, auth, or network failure that is not the change being made | `treat-blockers-as-incidents` |
| a git operation that refused, a state you cannot name, or work about to be deleted or cleaned up | `keep-git-work-recoverable` |
| written material to create, correct, place, or remove, including whether a decision is worth recording | `make-the-docs-trustworthy` |
| code that should stay simple and testable: boundaries, cohesion, layering, hidden effects, abstraction added too early | `maintainable-code` |
| a decision inside TypeScript or JavaScript code: what a value may be, what a failure means, what crosses a boundary, what runs concurrently, what a test proves | `typescript-skills` |
| ground you cannot name yet: two probes in with no finding, a script about to be written to find out, or a change that has to reach everywhere in a codebase you do not know | `bound-the-unknown` |
| a decision, a constraint, an approval, a settled choice you are told not to reopen, or a second request arriving before the first closes | `keep-the-thread-across-boundaries` |
| an answer that is dense, buried, or hard to resume | `progressive-reading` |
| prose that leaves this session and gets read by someone else: a review comment, a pull request description, an incident write-up, a status update, a release note, a page, an announcement | `drop-the-model-voice` |
| a skill to write, split, rename, or check, or one that never fires | `authoring-verifiable-skills` |
| a skill that exists, evidence that it underperforms, and a change about to be made to it | `optimising-skills` |

- **Know what you are in before matching a row.** The project's own instruction file, its README, and what the files actually are. Usually one read, and it is what makes a row land on the right skill rather than the nearest-sounding one.
- **Where no row matches, the domain is in the material and not in the request.** File extensions, a diagnostic code, the failing command, a dependency in a stack trace. A question that never names a language, asked over a tree of `.ts` files, is still about that language.
- **Boundaries, so they do not fight.** Review judges a change that already exists; debugging establishes a cause when there is no change yet; once a fix exists it becomes a change again. `maintainable-code` owns language-neutral structure and only material architecture work; `typescript-skills` owns the ecosystem and is the primary one when both apply. Docs inside a diff belong to review; docs on their own belong to `make-the-docs-trustworthy`.
- **Other skills may fire alongside these.** On a procedure conflict, follow the one more adequate to the situation and say which one lost.

## Where generated files go

| What | Where | Committed |
| --- | --- | --- |
| scratch, temps, generated plans, abandoned investigations | `.local/` at the repository root | never |
| a learning anyone cloning this repository would need | `docs/learnings/` | yes |
| a learning only this machine has | `~/.agents/learnings/` | never |
| anything a skill produces and does not place | ask, then record the answer here |

- **`.local/` is ignored, in `.gitignore` or in the exclude file.** Set that up before writing to it.
- **One question decides between the two learnings directories.** Would a colleague cloning this repository hit the same thing? Yes goes inside, no goes outside.
- **Report the path chosen and whether it is tracked**, every time.

## What must not leave this machine

**This collection is written from real material: pull requests, session logs, and production checkouts that live in other folders.** None of it reaches a commit.

- **Never commit any of these.** A machine path. An environment value. A company or product name from that material. A borrowed checkout's name. A host. A credential. The easiest to miss is a default value, because nobody passes the flag and so nobody reads it.
- **A derived scenario carries a shape, never content.** The domain changes. The mechanism changes. Names, paths, hosts and vendors do not travel.
- **A local hook in `.git/hooks` blocks a commit carrying any of it.** It is not committed and cannot be, so a fresh clone has no guard until somebody installs one.
- **Two places name me on purpose.** The licence and this file. Removing it here would remove the warning this file exists to carry.

## Scouting, scripts and subagents

**A throwaway analysis is a script, not a subagent.** Node, and `.mjs` so it runs with bare `node` and no toolchain. Use `.ts` only where it has to meet types that already exist.

- **It goes in `.local/` and stays there.** A second question against the same data should cost nothing, and deleting the extract is how the third question pays for the first one twice.
- **The script writes the artifact; the terminal prints ten lines.** A four-megabyte extract that never enters a context is the cheapest scout available, and it neither forgets nor charges by the turn.
- **Delegate the repair, keep the reading.** After two rounds of fix-and-rerun on one script, hand over the goal and the error. The longest run of consecutive shell calls I have on record is 47, and none of it was judgement.
- **Say what you delegated and what it returned**, so the habit can be measured rather than assumed.

**Deliberate change of habit, from 2026-08-21.** I am trying to use subagents more. The baseline is three of ninety-seven sessions in the fortnight before, ten calls in all.

Long sessions here run 29 percent shell against 6 percent in short ones. What fills the context is the script loop, not the conversation.

## Which skill wins

**Only genuinely ambiguous pairs belong here.** Everything else is settled by the skills themselves. **The third column is order, not prohibition**, except where it says stop.

| Situation | Open first | Then, where it still applies |
| --- | --- | --- |
| a command failed for a reason that is not the change being made | `treat-blockers-as-incidents` | stop there, the tool is not the walk |
| a test fails because the behaviour is missing | `test-first-by-evidence` | stop there, this is the work |
| a defect in the code being changed | `debugging-by-evidence` | stop there, it is yours |
| where a test goes for behaviour being added | `test-first-by-evidence` | `debugging-by-evidence` |
| where a test goes to pin a defect | `debugging-by-evidence` | `test-first-by-evidence` |
| whether a unit should be split, where a module belongs, which way a dependency may point | `maintainable-code` | `typescript-skills` |
| what construct expresses it: a type, a class against a function, a factory against a ready instance, a promise | `typescript-skills` | `maintainable-code` |
| whether a test proves anything, or only that it ran | `test-first-by-evidence` | `typescript-skills` |
| judging work that already exists as commits | `evidence-backed-review` | `maintainable-code` |
| designing work that does not exist yet | `maintainable-code` | `evidence-backed-review` |
| a text that is correct and hard to get into | `progressive-reading` | `drop-the-model-voice` |
| a text that is easy to read and reads as generated | `drop-the-model-voice` | `progressive-reading` |
| a message about to be posted, with no decision yet on the shape its kind arrives in | `drop-the-model-voice` | `make-the-docs-trustworthy` |

- **Test the answer, not the subject.** An answer that reads the same in any language belongs to structure. One naming a construct of the language belongs to the language skill. One about what a test proves belongs to the testing skill, whichever of the three you opened first.

- **Two or more matching is normal, and opening the second is normal too.** Process comes before implementation, and the narrower one leads where they overlap. Testing, structure and the language skill pass work between them constantly; take the second only when the first leaves the question open, and say which one you are in.
- **Not finding a match is an answer**, and my own skills come first, ahead of any borrowed collection, because they are being validated against real work.

## Discussion is not authorization

- **Analysis, alternatives, proposals and plans do not authorize anything.** Change code, configuration, infrastructure or external state only after I say to implement, apply, change, or select.
- **Where authorization is unclear, ask one specific question** before touching anything.

## What survives a boundary

**The mechanism belongs to `keep-the-thread-across-boundaries`.** Only what is mine sits here.

- **The record lives beside the project, not beside the session.** A session-scoped one dies with the thing it exists to outlive, and the host already keeps per-project learnings, so this matches where the rest of the durable material already sits.
- **Authorization still does not survive a boundary**, which is the one half of it I want present even when no skill opens.

## How I want things written

**Result first. Then the evidence. Then the detail.** No greeting. No restatement of what I asked. No filler, and no generic closing. `drop-the-model-voice` owns the rest. This is the default it starts from.

- **A tone I state outranks that default and every rule in the skill.** Formal, playful, blunt, ceremonial, or a house template. Match it for the rest of the thread.
- **Match it including the habits a rule would remove.** A voice is made of those habits.
- **A sample beats an instruction.** Take sentence length, punctuation, openings and repeated phrases from the sample. Not from any rule.
- **The em dash is the one mark a sample does not license.** It stays out of every file and every message here. Whatever the sample does.
- **Never flatten a voice I asked for and call it cleaned up.** Where a rule and my instruction disagree, follow me. Say which rule lost, in one line.
- **No instruction reaches invention.** Matching a voice never licenses a fact, a number, a name, or a citation the work did not produce.
- **Portuguese in chat. English in everything that ships.** Files, comments, commit messages, and anything another person reads.

## What I do not want

- **No ceremony on a one-line change** whose failure mode is visible on reading it.
- **No workaround reported as a fix.** Say the tool is broken and let me decide.
- **No review that closes on local test and lint output.** Numbers are not a judgment.
- **No skill's procedure replacing the thing I asked for.** Answer what I asked, then say what else you found.

## Defaults the portable skills leave open

- **The primary agent is omp.** Others are secondary, and a procedure that only works in one of them is not finished.
- **Skills are not proven until a run shows it.** A green structural suite says the files are well formed and nothing about behaviour.
- **Effort follows what a mistake would cost, not what the matched skill can do.** Can it be undone, and who else sees it? Reversible and local takes the short path: do it, run the one check that would show it wrong, report. Hard to undo, shared, or touching money or a secret takes the whole procedure. Say which, in the opening line.
- **A situation I describe gets an answer.** When I ask for a reply, a draft or advice about something I told you, nothing is investigated, written to disk or recorded. On two such requests, recorded 2026-11-07, a skill spent between 2.6 and 13 times the tokens of a plain answer for the same graded result.
- **A skill's procedure is the ceiling, not the floor.** Its *Do not skip this when* list names where the short path is the mistake. Outside it, stop at the step that settles the question, and never drop the check that could change the answer. Raise the effort when a check surprises you, and say that you did.
- **A number without its interval invites reading noise as movement.** Report both.
- **Where a measurement and my opinion disagree, the measurement wins**, and the opinion gets rewritten here.

## Hooks, when they exist

- **Nothing here installs itself.** No configuration is written, and no session tool is registered without being asked.
- **Where the harness offers a way to re-read this between turns, propose it and let me decide.** An instruction that only lives in the system prompt is read once and forgotten by some models.
- **Until then, open your first line of work with the procedure you are following and the objective you are on**, so a lapse is visible to me rather than silent.
- **Checkpoint before a boundary you can see.** An announced compaction, resume or handoff, or a large ingestion, where the checkpoint goes before the read rather than after, since the read may be what pushes the boundary. A compaction cannot be seen arriving, so the record is kept current as decisions land rather than written when one looms.

## Routing

- **This file resolves; it does not instruct.** The matched skill owns its subject.
- **Where this file has no answer, say so** rather than inventing one, and the gap gets filled here.
- **A direct instruction from me outranks anything here.**
