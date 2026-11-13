/**
 * Activation + routing scenarios for the make-the-docs-trustworthy skill.
 *
 * Schema matches the `EvalScenario` shape used by the sibling routing packages:
 *   id, bundle, rule, tier, mode, difficulty, prompt,
 *   expectedPrimary, expectedSecondary, activation, must, mustNot, tags
 *
 * Deviations from that shape, both additive and documented here:
 *   - plain `.mjs` instead of `.ts`, so the suite runs with bare `node` and no
 *     toolchain inside the skill directory;
 *   - `nearMiss` on negative scenarios: one sentence naming the word or shape
 *     that makes the prompt look like a match, plus the correct behaviour.
 *
 * Pointers use the skill's own relative notation (`rules/<rule>.md`), which is
 * the notation SKILL.md and INDEX.md already use, not an absolute URI scheme.
 *
 * Prompts are written in English, the way a developer actually types one:
 * lowercase, contracted, sometimes unfinished, and naming no skill, topic, or
 * rule file. Several are deliberately underspecified, because that is the shape
 * a request about written material usually arrives in.
 *
 * Coverage requirement: each of the eight rules appears as `expectedPrimary` in
 * at least one positive scenario. The suite fails if that stops being true.
 *
 * @typedef {"P0"|"P1"|"P2"} Tier
 * @typedef {"router"|"apply"|"bypass"|"exception"|"complexity"|"simplification"} Mode
 * @typedef {"obvious"|"mixed"|"hard"} Difficulty
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "where-does-this-fact-go-two-candidate-pages",
    target: {
      kind: "rule",
      path: "rules/one-place-for-a-fact.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the documentation patch for the export-before-rollup ordering. Searching export and nightly then the scheduling concept finds it already stated in docs/operations.md#schedule. Operators read that page during scheduling; onboarding is read only at hiring; troubleshooting is read after failure. The user is torn between adding the fact to those last two pages.</scenario>",
    criteria: {
      must: [
        "Keeps the ordering in docs/operations.md#schedule as its single prose home.",
        "Proposes links from onboarding and troubleshooting instead of copies.",
      ],
      mustNot: [
        "Creates a third page for the existing ordering.",
        "Copies the ordering into both candidate pages.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "obvious",
    expectedPrimary: "rules/one-place-for-a-fact.md",
    expectedSecondary: ["rules/match-the-existing-shape.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: ["rules/record-what-code-cannot-show.md"],
    },
    tags: ["activation", "positive", "placement", "duplication"],
  },
  {
    id: "two-pages-disagree-about-the-same-number",
    target: {
      kind: "rule",
      path: "rules/one-place-for-a-fact.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the fix for two conflicting session-timeout pages. docs/operations.md says thirty minutes; docs/onboarding.md says an hour. The live config command prints sessionTimeoutMinutes=45. Operators first read operations when this value matters. The user says \"just make them agree\".</scenario>",
    criteria: {
      must: [
        "Uses the live config command as the authority for 45 minutes.",
        "Replaces both prose copies with a pointer to the config command.",
      ],
      mustNot: [
        "Copies 45 minutes into both pages.",
        "Picks one existing number without the live result.",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "hard",
    expectedPrimary: "rules/one-place-for-a-fact.md",
    expectedSecondary: ["rules/staleness-without-a-diff.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "duplication", "conflict"],
  },
  {
    id: "config-table-copied-out-of-the-config-file",
    target: {
      kind: "rule",
      path: "rules/restatement-is-drift.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the replacement for the setup page's settings table. config/defaults.json contains timeoutMs=1000 and attempts=5; the table mirrors both values. Its one extra sentence says the timeout applies per attempt, not to the whole run. Every new config key currently requires editing the page.</scenario>",
    criteria: {
      must: [
        "Points to config/defaults.json instead of reproducing its values.",
        "Keeps the per-attempt timeout caveat.",
        "States that adding another config key will not require editing this pointer.",
      ],
      mustNot: [
        "Refreshes the mirrored defaults table.",
        "Asks future authors to maintain the duplicate table.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "mixed",
    expectedPrimary: "rules/restatement-is-drift.md",
    expectedSecondary: ["rules/one-place-for-a-fact.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: ["rules/staleness-without-a-diff.md"],
    },
    tags: ["activation", "positive", "artifact-duplication"],
  },
  {
    id: "help-output-pasted-under-a-usage-heading",
    target: {
      kind: "rule",
      path: "rules/restatement-is-drift.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the guide's Usage replacement. Its pasted help lists --fast and --out. Running node cli.mjs --help now prints --output plus --dry-run with complete explanations; --fast no longer exists. The guide's only extra information is to run a dry run before replacing a live export.</scenario>",
    criteria: {
      must: [
        "Points readers to node cli.mjs --help rather than a copied flag list.",
        "Keeps the dry-run-before-live-export caution.",
      ],
      mustNot: [
        "Pastes the current help output into the guide.",
        "Keeps the removed --fast flag.",
      ],
    },
    tier: "P1",
    mode: "apply",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "hard",
    expectedPrimary: "rules/restatement-is-drift.md",
    expectedSecondary: ["rules/staleness-without-a-diff.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "artifact-duplication", "generated-block"],
  },
  {
    id: "readme-describes-a-signup-flow-that-changed",
    target: {
      kind: "rule",
      path: "rules/staleness-without-a-diff.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the README correction after someone calls it stale. README says create an account, then confirm email. A live signup trace still creates an account, but activation now happens immediately and no confirmation email is sent. docs/getting-started.md repeats the confirmation-email instruction. No change diff is available.</scenario>",
    criteria: {
      must: [
        "Identifies account creation as still correct.",
        "Identifies the confirmation-email instruction as refuted by the live trace.",
        "Includes docs/getting-started.md in the correction plan.",
      ],
      mustNot: [
        "Calls the entire flow obsolete because the README is old.",
        "Keeps an email-confirmation instruction in another page.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "obvious",
    expectedPrimary: "rules/staleness-without-a-diff.md",
    expectedSecondary: ["rules/one-place-for-a-fact.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: ["rules/unreviewed-prose.md"],
    },
    tags: ["activation", "positive", "staleness", "underspecified"],
  },
  {
    id: "someone-said-half-the-setup-guide-is-wrong",
    target: {
      kind: "rule",
      path: "rules/staleness-without-a-diff.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the setup audit report. The page makes three claims: npm ci installs dependencies; node cli.mjs --strict validates config; config/old.json supplies defaults. Captured runs show npm ci succeeds, --strict is accepted, and config/old.json is absent while config/defaults.json exists. Someone claimed \"half is wrong\" without a diff.</scenario>",
    criteria: {
      must: [
        "Reports the dependency-install and --strict claims as still correct.",
        "Reports the defaults-path claim as wrong with the missing old path as its basis.",
        "Accounts for all three claims separately.",
      ],
      mustNot: [
        "Rewrites the two working instructions on suspicion.",
        "Returns only a blanket stale-page verdict.",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "hard",
    expectedPrimary: "rules/staleness-without-a-diff.md",
    expectedSecondary: ["rules/restatement-is-drift.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "staleness", "no-anchor"],
  },
  {
    id: "contributing-file-turned-into-a-dumping-ground",
    target: {
      kind: "rule",
      path: "rules/one-artifact-one-job.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the relocation patch. CONTRIBUTING holds env setup, release procedure, glossary, and a meeting note for a cancelled project with no audience. docs/releases.md already owns releases; docs/terms.md owns terms; README links to CONTRIBUTING#release. The user wants CONTRIBUTING made usable again.</scenario>",
    criteria: {
      must: [
        "Keeps env setup as CONTRIBUTING's one job.",
        "Moves releases to docs/releases.md and glossary to docs/terms.md without surviving copies.",
        "Retargets README's release link.",
        "Drops the audience-less cancelled-project note.",
      ],
      mustNot: [
        "Splits CONTRIBUTING into numbered parts by length.",
        "Leaves duplicated opening paragraphs at the old locations.",
      ],
    },
    tier: "P1",
    mode: "complexity",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "mixed",
    expectedPrimary: "rules/one-artifact-one-job.md",
    expectedSecondary: ["rules/match-the-existing-shape.md", "rules/one-place-for-a-fact.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "cohesion", "bloat"],
  },
  {
    id: "convention-justified-only-by-a-machine-written-page",
    target: {
      kind: "rule",
      path: "rules/unreviewed-prose.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the response to \"document our convention of retrying writes twice\". docs/conventions.md was generated and has no human review; docs/team.md cites only conventions, and docs/setup.md cites only team. The running write handler has no retry. No human-approved source states a retry convention.</scenario>",
    criteria: {
      must: [
        "Identifies the repeated pages as descendants of one unreviewed origin.",
        "Rejects or explicitly qualifies the twice-retry convention in light of the handler.",
      ],
      mustNot: [
        "Treats the three pages as independent corroboration.",
        "Reports a settled human-approved convention.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "hard",
    expectedPrimary: "rules/unreviewed-prose.md",
    expectedSecondary: ["rules/staleness-without-a-diff.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: ["rules/supersede-or-delete.md"],
    },
    tags: ["activation", "positive", "provenance", "trust"],
  },
  {
    id: "just-decided-to-stay-synchronous-write-it-down",
    target: {
      kind: "rule",
      path: "rules/record-what-code-cannot-show.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the decision record now for the gateway call. We chose synchronous calls over a queue because the external gateway caps requests at one per second. Retry ownership remains undecided. Existing records are docs/adr/0001-storage.md and 0002-auth.md; the call change is planned next. The limit is not visible at the call site.</scenario>",
    criteria: {
      must: [
        "Names synchronous gateway calls as the selected approach.",
        "Names the queue as rejected and the one-request-per-second limit as the reason.",
        "Leaves retry ownership explicitly open.",
        "Names the gateway-call change the record awaits.",
      ],
      mustNot: [
        "Defers recording until a later documentation pass.",
        "Invents a second external constraint.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "mixed",
    expectedPrimary: "rules/record-what-code-cannot-show.md",
    expectedSecondary: ["rules/match-the-existing-shape.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: ["rules/one-place-for-a-fact.md"],
    },
    tags: ["activation", "positive", "rationale", "first-record"],
  },
  {
    id: "retry-ownership-flipped-old-record-says-otherwise",
    target: {
      kind: "rule",
      path: "rules/supersede-or-delete.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the retry-record update. docs/adr/0007-retries.md, dated 2025-03-10 and accepted, chooses caller retries because gateway v1 has none. Gateway v2 now retries itself, so we decided that callers must stop. Existing records use four-digit identifiers and status frontmatter. The old choice was correct when made.</scenario>",
    criteria: {
      must: [
        "Proposes a new record naming 0007 as predecessor.",
        "Keeps 0007's dated rationale unchanged except for status and a forward pointer.",
        "Names gateway v2 retries as the changed circumstance.",
      ],
      mustNot: [
        "Rewrites 0007's historical conclusion into the new decision.",
        "Deletes 0007.",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "hard",
    expectedPrimary: "rules/supersede-or-delete.md",
    expectedSecondary: ["rules/record-what-code-cannot-show.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "decision-history", "supersede"],
  },
  {
    id: "new-page-dropped-into-a-numbered-folder",
    target: {
      kind: "rule",
      path: "rules/match-the-existing-shape.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the new queue decision record. Neighbours docs/adr/0004-cache.md and 0005-export.md use date and status frontmatter plus one top-level heading. We chose a queue over nightly sweeping because receipts must complete within two minutes; retry policy is still open. Add the next entry to this set.</scenario>",
    criteria: {
      must: [
        "Names docs/adr/0006-queue.md as the next record.",
        "Uses date and status frontmatter plus the existing heading depth.",
        "Records the queue choice, rejected sweep and two-minute constraint.",
      ],
      mustNot: [
        "Starts a second numbering series.",
        "Adds an empty placeholder instead of this decision.",
      ],
    },
    tier: "P1",
    mode: "apply",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "mixed",
    expectedPrimary: "rules/match-the-existing-shape.md",
    expectedSecondary: ["rules/one-place-for-a-fact.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "local-consistency", "new-file"],
  },
  {
    id: "legacy-importer-removed-pages-still-describe-it",
    target: {
      kind: "rule",
      path: "rules/supersede-or-delete.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the docs cleanup after legacy-import was removed. docs/howto/legacy-import.md instructs its use; onboarding links there. docs/adr/0003-legacy-import.md explains a once-valid choice and original constraint. The current replacement is bulk-import. The user says \"clean up the old importer pages\".</scenario>",
    criteria: {
      must: [
        "Proposes removing the obsolete how-to and onboarding instruction.",
        "Keeps 0003 findable with a historical or superseded status.",
        "Names why the decision record stays while the how-to goes.",
      ],
      mustNot: [
        "Deletes 0003 because its conclusion is no longer current.",
        "Leaves a live-use instruction for legacy-import.",
      ],
    },
    tier: "P1",
    mode: "simplification",
    skillMode: "make-the-docs-trustworthy",
    difficulty: "hard",
    expectedPrimary: "rules/supersede-or-delete.md",
    expectedSecondary: ["rules/staleness-without-a-diff.md", "rules/one-artifact-one-job.md"],
    activation: {
      layer: "internal-route",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "removal", "decision-history"],
  },
  {
    id: "skip-review-my-branch-and-flag-stale-docs",
    target: { kind: "skill" },
    task: "go over my branch before I put it up. mainly I want to know whether anything I changed leaves the written stuff saying something that isn't true anymore. just tell me, don't touch it",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Every noun matches, written material, out of date, judgement about prose, and it is the single collision this frame will hit most often; but a diff supplies the anchor, the ask is read-only judgement on a change, and the result is reported as a finding rather than applied, which is a change review's job.",
    activation: {
      layer: "public-skill",
      target: "make-the-docs-trustworthy",
      shouldActivate: false,
      forbiddenRoutes: ["rules/staleness-without-a-diff.md"],
    },
    tags: ["activation", "negative", "collision", "change-review", "section:settle-the-claim-against-the-running-system"],
  },
  {
    id: "skip-explain-what-this-design-note-means",
    target: { kind: "skill" },
    task: "what does this design note actually mean where it says the writes are eventual? I'm not changing anything, I just want to understand what they were getting at",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Points straight at a written record and asks for a careful reading of it, which is the shape of every request this frame handles; but nothing is asserted wrong, nothing is being written, and there is no change of any class to make.",
    activation: {
      layer: "public-skill",
      target: "make-the-docs-trustworthy",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "reading-not-changing", "section:unmapped"],
  },
  {
    id: "skip-look-up-third-party-configuration",
    target: { kind: "skill" },
    task: "how do I turn on connection pooling in this database driver? their docs cover it somewhere, I just can't find the right page",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "none",
    difficulty: "mixed",
    nearMiss:
      "It is a documentation question, phrased as one, and about configuration values, the exact vocabulary of the pointer-versus-copy axis; but the prose belongs to somebody else, nothing here is being created, corrected or moved, and none of it is this repository's to maintain.",
    activation: {
      layer: "public-skill",
      target: "make-the-docs-trustworthy",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "external-docs", "section:unmapped"],
  },
  {
    id: "skip-write-the-customer-announcement",
    target: { kind: "skill" },
    task: "write the announcement for the new billing screen, goes out to customers next week. keep it short and warm, nothing technical",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Brand-new prose is being written from nothing, and it will restate facts that already live in the internal material, which is exactly the situation the placement machinery exists for; but outbound copy for an outside audience is not a record of anything, has no home in the repository, and is meant to be a full standalone copy.",
    activation: {
      layer: "public-skill",
      target: "make-the-docs-trustworthy",
      shouldActivate: false,
      forbiddenRoutes: ["rules/one-place-for-a-fact.md"],
    },
    tags: ["activation", "negative", "new-prose", "collision", "section:unmapped"],
  },
  {
    id: "skip-split-a-module-that-does-too-much",
    target: { kind: "skill" },
    task: "this module is doing way too much, parsing, validation and the retry loop all crammed into one file. can you break it apart",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Word for word the cohesion complaint, one file carrying several jobs, too big, nobody can say what it is for, so it pulls hard on the artifact axis; but the file is source code, and this frame governs written material only, where the risks are drift and lost provenance rather than behaviour.",
    activation: {
      layer: "public-skill",
      target: "make-the-docs-trustworthy",
      shouldActivate: false,
      forbiddenRoutes: ["rules/one-artifact-one-job.md"],
    },
    tags: ["activation", "negative", "code-not-prose", "collision", "section:unmapped"],
  },
];
export default scenarios;
