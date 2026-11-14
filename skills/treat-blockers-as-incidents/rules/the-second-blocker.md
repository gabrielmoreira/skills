---
id: treat-blockers-as-incidents.the-second-blocker
owner: treat-blockers-as-incidents
canonical: true
severity: hard-gate
references: [incident postmortem practice]
---

# The Second Blocker

Decision: **Clearing the first blocker proves the first blocker is gone, and nothing else.** Treat what appears behind it as independent until observed otherwise. Whether the first fix was a contortion belongs to `rules/workarounds-are-findings.md`.

Use when:
- **A fix worked and something new failed immediately.**
- **You are about to report the first repair as the resolution.**
- **The original command still does not complete**, though its first error is gone.
- **A retry gets further each time** without ever finishing.

Do:
- **Re-run the original command after every fix**, and read how far it now gets.
- **State the first fix as removing the first failure only.** Never as the repair.
- **Number the blockers and carry the count in the report.** Two found is a different story from one.
- **Establish each one separately.** A shared symptom is not a shared cause.
- **At each blocker behind a cleared one, check the next fix against the ceiling you named.** Continue where it is reversible, local, and inside it; hand back where it is not. Depth warns that the environment, not the command, is becoming the subject.

Avoid:
- **Reporting a partial clearance as done.**
- **Assuming the second failure is a consequence of the first fix.** It is usually older than the fix.
- **Folding several blockers into one finding.** The next person hits them one at a time.

Each run gets further, and the third fix is of a different kind:

```
$ ./run-tests
  Error: cannot find module 'sharp'
$ ./run-tests                      # after installing it
  Error: EACCES  permission denied, open 'cache/fontconfig'
$ ./run-tests                      # after fixing the permission
  Error: connect ECONNREFUSED 127.0.0.1:5432
```

Reporting the first as the fix would have been true and useless. The
first two were local and reversible. The third means starting a
database nobody asked for, so the right move there is to hand back
with all three named, not to clear it and look for a fourth. Had it
been one documented local switch, continuing was right.

Verify:
- **Quote the original command's output after each fix**, showing how far it reached.
- **Name every blocker found, numbered**, each with its own state.
- **State plainly whether the original goal is now reachable.**
