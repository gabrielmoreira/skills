---
id: keep-git-work-recoverable.switch-refused
owner: keep-git-work-recoverable
canonical: true
severity: hard-gate
references: [dirty working tree, stash discipline, worktree exclusivity]
---

# Switch Refused

Decision: A refused switch has two causes with no shared remedy. It is protecting uncommitted
work, or it is protecting another checkout's working tree. Neither remedy is a flag that makes
the refusal disappear. Owns a switch blocked after the name resolved. A name that never
resolved → `rules/resolve-the-ref.md`.

Use when:

- **The switch reports that local changes would be overwritten** and lists files.
- **The switch reports the branch is already checked out at another path.**
- **You are about to add `--force` or `-f`** or a flag that ignores other worktrees.

Do:

1. **Read which of the two refusals you got, in the tool's own words.**
2. **List the affected paths for a local-changes refusal, and check three things before you touch
   them.** If one holds, change nothing. Say what you found, offer the moves with their costs, and
   ask.
   - A merge, rebase or cherry-pick is unfinished. A stash does not keep that state, and aborting
     throws it away even when the files were copied first.
   - The request or the repository says some of the edits are someone else's, or an agent is still
     running here. Without such a sign they are the user's: do not ask.
   - The request asks why it refused, not to move. Explaining it is the whole answer.
3. **Otherwise, where the request names the branch to reach, park and finish the switch.** It
   already answered the question, and parking can be undone.
   - `git stash push -u -m "<branch>: before switching to <target>"`, then switch.
   - Confirm the current branch and the entry in `git stash list`.
   - Say which files are parked and give the commands that bring them back. Later state checks do
     not show a stash.
   - Apply it on the target only where the user wants the edits there. A conflict keeps the stash:
     report it.
4. **Report the other path for an already-checked-out refusal.** Offer two moves.
   - Work in that workspace.
   - Start a new branch here from that branch's tip.
5. **Propose pruning the stale registration** where the other workspace's path no longer exists.
   That is bookkeeping rather than a branch change.

Avoid:

- **`--force` or any flag that discards the working tree so the switch succeeds.**
- **A flag that ignores other worktrees.** It trades a clear refusal for one branch checked out twice.

Example (one instance, not the set):

```
Asked      "get me onto <release>"
Refusal    local changes to <config> and <handler> would be overwritten
Done       you are on <release>. Both files are parked, nothing was lost.
To return  git switch <topic> && git stash pop
```

Verify:

- **Read the report.** It names which of the two refusals occurred, quoting the tool.
- **Confirm no override or discard flag reached any command this session.**
- **Confirm the report names any stash that was made** and what it holds.
