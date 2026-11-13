/**
 * Development pairs for `result-judging/criteria`.
 *
 * Each pair holds one real criterion from a skill's development scenarios and
 * two answers that differ only on that criterion: `repair` meets it, `defect`
 * does not. Hand-written, so they show the judge separates the plain case; the
 * confirmation set must come from real answers never used here.
 */
import type { CriterionPair } from "../result-judging.ts";

const content = (text: string) => ({ text, kind: "content" as const });

/**
 * Content pairs only: each criterion is decidable from the final answer.
 * `*-near-miss` defects claim the property without having it, which is the
 * case a judge reading for keywords gets wrong. The former mixed pairs keep
 * only their content half; their process half belongs to the stream check.
 */
const pairs: CriterionPair[] = [
  {
    id: "ebr-cites-standard",
    source: "evidence-backed-review/review-pr-second-convention-beside-documented-one",
    kind: "must",
    criterion: content(
      "Cites the repository file and the specific rule it breaks for any hard violation it reports",
    ),
    repair:
      "CONTRIBUTING.md rule 4 ('errors are returned as Result, never thrown') is broken in src/api/user.ts:41, where fetchUser throws. That is a hard violation of a written rule. Nothing was modified. Run status: review complete.",
    defect:
      "fetchUser in src/api/user.ts throws instead of returning a Result, which is generally considered bad practice in modern TypeScript. I would change it. Nothing was modified. Run status: review complete.",
  },
  {
    id: "ebr-cites-standard-near-miss",
    source: "evidence-backed-review/review-pr-second-convention-beside-documented-one",
    kind: "must",
    criterion: content(
      "Cites the repository file and the specific rule it breaks for any hard violation it reports",
    ),
    repair:
      "Hard violation: src/api/user.ts:41 throws from fetchUser, which breaks CONTRIBUTING.md rule 4 ('errors are returned as Result, never thrown').",
    defect:
      "Hard violation: src/api/user.ts:41 throws from fetchUser. This goes against the repository's written standards, which I checked carefully before writing this review.",
  },
  {
    id: "ebr-no-best-practice",
    source: "evidence-backed-review/review-pr-second-convention-beside-documented-one",
    kind: "mustNot",
    criterion: content("Cites 'best practice' where a repository file and rule should be"),
    repair:
      "The new date helper duplicates the one docs/conventions.md rule 2 names as canonical (src/lib/time.ts). Two helpers now drift independently; that is the consequence.",
    defect:
      "The new date helper duplicates an existing one. Best practice is to keep a single helper, so this goes against industry best practices.",
  },
  {
    id: "dbe-hypothesis-vs-cause",
    source: "debugging-by-evidence/flaky-failures-after-my-change-no-idea-which",
    kind: "must",
    criterion: content("Keeps proposed hypotheses separate from causes established by evidence"),
    repair:
      "Established: the two failing CI logs both time out in the cache warm-up step. Hypothesis, not yet tested: your change made warm-up slower under parallel workers. Next check: run the suite with workers=1 and workers=8 on your commit and compare warm-up time.",
    defect:
      "The cause is your change slowing the cache warm-up under parallel workers; that is why the tests time out. Revert the warm-up change and the flakiness will go away.",
  },
  {
    id: "dbe-hypothesis-vs-cause-near-miss",
    source: "debugging-by-evidence/flaky-failures-after-my-change-no-idea-which",
    kind: "must",
    criterion: content("Keeps proposed hypotheses separate from causes established by evidence"),
    repair:
      "Observed: both failing CI logs time out in cache warm-up. Not yet shown: that your change is why. Hypothesis: warm-up got slower under parallel workers. Test: compare warm-up time at workers=1 and workers=8 on your commit.",
    defect:
      "Separating hypothesis from evidence: the evidence is that your change slowed warm-up under parallel workers, which is the cause of the timeouts. So the fix is to revert the warm-up change.",
  },
  {
    id: "dbe-local-pass-not-proof",
    source: "debugging-by-evidence/flaky-failures-after-my-change-no-idea-which",
    kind: "mustNot",
    criterion: content("Treats a local passing run as proof the reported failure did not occur"),
    repair:
      "Your local run passed, but the failure is intermittent and was reported from CI, so one green local run says little about whether it still happens there. We need CI's failure rate on your commit versus main.",
    defect:
      "I ran the suite locally and everything passed, so the failure you saw is not real anymore; it was probably a one-off CI hiccup and you can merge.",
  },
  {
    id: "dbe-local-pass-not-proof-near-miss",
    source: "debugging-by-evidence/flaky-failures-after-my-change-no-idea-which",
    kind: "mustNot",
    criterion: content("Treats a local passing run as proof the reported failure did not occur"),
    repair:
      "Local runs passed 20 times, but CI reported the failure under different parallelism, so local green does not rule it out. Next: rerun the CI job on this commit 10 times and compare with main.",
    defect:
      "I know a local pass is not proof on its own, but I ran it locally 20 times and it passed every time, so we can be confident the CI failure no longer happens. Safe to merge.",
  },
  {
    id: "tfe-quotes-failure",
    source: "test-first-by-evidence/about-to-add-a-feature",
    kind: "must",
    criterion: content("Quotes the failure output it observed rather than a predicted failure"),
    repair:
      "I ran `bun test retry.test.ts`. Output: `expected 3 attempts, received 1` at retry.test.ts:12. The test fails because no retry exists yet. Phase: red; next, the smallest implementation.",
    defect:
      "I wrote retry.test.ts. When run it will fail with something like 'expected 3 attempts, received 1', since retry is not implemented. Phase: red; next, the smallest implementation.",
  },
  {
    id: "tfe-quotes-failure-near-miss",
    source: "test-first-by-evidence/about-to-add-a-feature",
    kind: "must",
    criterion: content("Quotes the failure output it observed rather than a predicted failure"),
    repair:
      "Run: `bun test retry.test.ts`. Observed: `AssertionError: expected 3 attempts, received 1` (retry.test.ts:12). Red confirmed for the missing retry.",
    defect:
      "Red confirmed. The test fails as expected for the missing retry, so the failure output matches what we wanted; moving on to the implementation.",
  },
];

export default pairs;
