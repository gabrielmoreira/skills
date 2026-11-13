# Check Verdicts

Decision: Check a claimed PASS against the relevant assertions and exit status; a numeric score alone is not a PASS.

Use when:
- A check returns PASS or FAIL.
- A report claims a check accepted the artifact.

Do:
- Match the run to the artifact revision.
- Inspect which assertions ran.
- Treat skipped assertions as unchecked.

Avoid:
- Treating a successful process exit as proof an assertion ran.

Verify:
- Feed a known violating artifact to the check and observe the relevant assertion reject it.
