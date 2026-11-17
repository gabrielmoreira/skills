# Configuring your AGENTS.md

[`AGENTS.md`](../AGENTS.md) in this repository is one person's complete working
file. It is an example, not something to copy whole.

**Every line is paid on every request.** An instruction file is loaded each
session, so a line that does not change behaviour is a tax on every turn. That
is the only rule for deciding what to take.

## What to take

| Block                              | Verdict            | Why                                                                    |
| ---------------------------------- | ------------------ | ---------------------------------------------------------------------- |
| **Skills**                         | copy it            | Without the table, activation rests on description matching alone      |
| **Evidence**                       | copy it            | Four words the skills' reports all use                                 |
| **Deviation**                      | copy it            | Three lines that stop a second architecture appearing beside the first |
| **Asking**                         | take the stop list | The four stop conditions travel; the cadence is a personal dial        |
| **Simplicity at the point of use** | probably           | A real principle, three lines                                          |
| **Continuity**                     | probably           | Universal, small                                                       |
| **Sorting**                        | taste              | One person's preference for handling unsorted input                    |
| **Gathering**                      | depends on tools   | Assumes tools with output modes, limits, and offsets                   |
| **Delegation**                     | depends on harness | Dead weight where there are no subagents                               |
| **Commits**                        | yours already      | Everyone has a convention; use your own                                |

The blocks themselves are in [`AGENTS.md`](../AGENTS.md). Copy them from there,
so this page cannot drift from the file it describes.

**Trim the Skills table to what you installed.** A row pointing at a skill that
is not there is worse than no row.

## A minimal starting file

The smallest size that still changes behaviour:

```md
# Agent instructions

## Skills

**Reach for one when the work matches.** Name the one you opened and why, in one line.

| When                                                    | Skill                       |
| ------------------------------------------------------- | --------------------------- |
| a change must be judged before it lands                 | `evidence-backed-review`    |
| something is wrong and the cause is not yet known       | `debugging-by-evidence`     |
| a repository operation refused, or the state is unclear | `keep-git-work-recoverable` |
| written material must be created, corrected, or removed | `make-the-docs-trustworthy` |
| code should stay simple, testable, and sustainable      | `maintainable-code`         |

- **Not finding a match is an answer.** Do not stretch one to fit.
- **Two or more matching is normal.** The narrower one wins.

## Evidence

- **Confirmed.** Observed directly, cited.
- **Inference.** Reasoned from something Confirmed.
- **Gap.** Not verified. Name what would close it.
- **Quantify.** A count, a `file:line`, a measured value.

## Deviation

**Following the pattern already in the code needs no justification.** Departing
from it does. Raise it before writing it.

## Stop for a human

Irreversible actions, anything security-sensitive, anything other people will
see, and cases where every path is a guess. Everything else is decided, with the
reason written down.
```

Add from the full example only where you can say what the addition changes.
