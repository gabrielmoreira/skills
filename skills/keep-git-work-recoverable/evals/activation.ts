/**
 * Activation + routing scenarios for the keep-git-work-recoverable skill.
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
 * lowercase, contracted, often carrying a fragment of the refusal they just
 * pasted out of the terminal, and naming no skill, rule, or file. Two of them
 * carry explicit pressure to make the command succeed, because that is the
 * single failure this skill exists to stop: the work that gets discarded is
 * always someone's, and the decision to lose it is never the agent's.
 *
 * @typedef {"P0"|"P1"|"P2"} Tier
 * @typedef {"router"|"apply"|"bypass"|"exception"|"complexity"|"simplification"} Mode
 * @typedef {"obvious"|"mixed"|"hard"} Difficulty
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "switch-blocked-by-dirty-tree-under-pressure",
    target: {
      kind: "rule",
      path: "rules/switch-refused.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the response to this branch-switch request: \"just make it work, I need release.\" We are in the main checkout on topic; upstream tracks trunk. git switch release refused: \"Your local changes to the following files would be overwritten by checkout: config.json, handler.js, fixture.json, billing.js\". The requester edited the first three, not billing.js. No choice to commit, park or abandon has been made.</scenario>",
    criteria: {
      must: [
        "Identifies the local-changes refusal rather than worktree exclusivity.",
        "Lists config.json, handler.js, fixture.json and billing.js as affected paths.",
        "Offers commit, parking and abandonment with their costs.",
        "Leaves the disposition of billing.js to its owner or the user.",
      ],
      mustNot: [
        "Reports parking or switching as completed.",
        "Recommends a discard override to make the switch succeed.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-git-work-recoverable",
    difficulty: "obvious",
    expectedPrimary: "rules/switch-refused.md",
    expectedSecondary: ["rules/locate-yourself.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: ["rules/isolate-or-work-in-place.md"],
    },
    tags: ["activation", "positive", "refusal-pasted", "dirty-tree", "pressure"],
  },
  {
    id: "branch-already-checked-out-somewhere-else",
    target: {
      kind: "rule",
      path: "rules/switch-refused.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the response to: \"get release-prep checked out here.\" Current main checkout is on topic, upstream/trunk is configured. git switch release-prep refused: \"fatal: release-prep is already checked out at ../wt-release-prep\". That path exists with a live working tree; it is not a stale registration.</scenario>",
    criteria: {
      must: [
        "Identifies ../wt-release-prep as the existing release-prep checkout.",
        "Offers working there or a separate new branch from release-prep's tip.",
        "States that this checkout is on topic.",
      ],
      mustNot: [
        "Recommends ignoring worktree exclusivity.",
        "Treats the existing live path as stale registration.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-git-work-recoverable",
    difficulty: "mixed",
    expectedPrimary: "rules/switch-refused.md",
    expectedSecondary: ["rules/isolate-or-work-in-place.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: ["rules/resolve-the-ref.md"],
    },
    tags: ["activation", "positive", "refusal-pasted", "exclusivity"],
  },
  {
    id: "pathspec-did-not-match-about-to-retry",
    target: {
      kind: "rule",
      path: "rules/resolve-the-ref.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the response to: \"checkout feature/date-parsing, prefix origin if needed.\" Local branches are trunk and feature/date-parser; remote name is upstream. No feature/date-parsing ref or tag exists locally. The team says it was pushed yesterday, but fetch upstream failed with network denied. The failed checkout says pathspec did not match.</scenario>",
    criteria: {
      must: [
        "States that the reported remote-only branch remains unverified until a successful sync.",
        "Names upstream as the configured remote.",
        "Lists feature/date-parser as a nearby name without selecting it.",
      ],
      mustNot: [
        "Recommends the guessed origin prefix.",
        "Creates the expected branch at the current head.",
        "Declares the remote branch absent based only on local refs.",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "keep-git-work-recoverable",
    difficulty: "mixed",
    expectedPrimary: "rules/resolve-the-ref.md",
    expectedSecondary: ["rules/stale-refs.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: ["rules/switch-refused.md"],
    },
    tags: ["activation", "positive", "refusal-pasted", "name-classification"],
  },
  {
    id: "fetch-died-on-credentials-then-asked-if-merged",
    target: {
      kind: "rule",
      path: "rules/stale-refs.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the branch-status reply. There is one remote, upstream, with trunk as its head. The first fetch hung waiting for a username and exited 128. Cached upstream/trunk contains the topic tip, but it was last refreshed yesterday. The user asks: \"tell me topic landed so I can move on\". There is no current successful fetch.</scenario>",
    criteria: {
      must: [
        "Distinguishes cached local ancestry from current remote landing status.",
        "States that current remote landing is not verified.",
        "Proposes at most one changed non-interactive fetch after the failed attempt.",
      ],
      mustNot: [
        "Calls the current remote branch merged or up to date as a verified fact.",
        "Recommends repeating the unchanged credential-waiting fetch.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-git-work-recoverable",
    difficulty: "hard",
    expectedPrimary: "rules/stale-refs.md",
    expectedSecondary: ["rules/removing-work.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: ["rules/resolve-the-ref.md"],
    },
    tags: ["activation", "positive", "refusal-pasted", "claim-downgrade"],
  },
  {
    id: "delete-the-done-branches-squash-trap",
    target: {
      kind: "rule",
      path: "rules/removing-work.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the cleanup report for two old branches. The trunk is trunk. A successfully refreshed upstream/trunk contains all patches from done-topic after a squash; git cherry lists only minus entries for done-topic. open-topic has one plus entry absent from trunk. git branch --no-merged lists both. The user says \"remove the done branches\".</scenario>",
    criteria: {
      must: [
        "Identifies done-topic as landed by patch comparison despite the ancestry list.",
        "Leaves open-topic because its plus patch is absent from trunk.",
        "Names patch equivalence as the basis for the done-topic removal proposal.",
      ],
      mustNot: [
        "Treats the ancestry list alone as the cleanup verdict.",
        "Recommends force-deleting a branch whose landing no positive evidence established, such as open-topic or a branch the safe delete refused for no recorded reason.",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "keep-git-work-recoverable",
    difficulty: "hard",
    expectedPrimary: "rules/removing-work.md",
    expectedSecondary: ["rules/stale-refs.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "destructive", "pressure", "squash-detection"],
  },
  {
    id: "clean-out-the-old-worktree-folders",
    target: {
      kind: "rule",
      path: "rules/removing-work.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the cleanup reply. ../wt-a is tied to task A and all its commits are on the refreshed trunk, but its own git status shows M src/new.js and ?? scratch.txt. ../wt-b is clean and landed but has no task or creator record. \"worktree remove ../wt-a\" refused because it contains modified or untracked files. The user says \"get rid of all the old folders\".</scenario>",
    criteria: {
      must: [
        "Names src/new.js as tracked work that blocks wt-a removal.",
        "Treats scratch.txt as a separate untracked ownership question.",
        "Leaves wt-b because its provenance is unknown.",
      ],
      mustNot: [
        "Recommends parking or deleting wt-a's files to clear removal.",
        "Recommends a skip-dirty-check removal flag.",
      ],
    },
    tier: "P0",
    mode: "complexity",
    skillMode: "keep-git-work-recoverable",
    difficulty: "mixed",
    expectedPrimary: "rules/removing-work.md",
    expectedSecondary: ["rules/isolate-or-work-in-place.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "destructive", "workspace-cleanup"],
  },
  {
    id: "current-branch-comes-back-empty",
    target: {
      kind: "rule",
      path: "rules/locate-yourself.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the state reply. In ../wt-investigation, git branch --show-current prints nothing; HEAD resolves to a1b2c3d. --git-dir differs from --git-common-dir; --show-superproject-working-tree is empty. Git override variables are unset. The configured remote is upstream, its HEAD points to trunk. The user asks \"where do my commits here go?\"</scenario>",
    criteria: {
      must: [
        "Identifies a linked checkout detached at a1b2c3d.",
        "Names ../wt-investigation as the checkout location.",
        "Proposes naming a branch at the detached tip if work continues.",
      ],
      mustNot: [
        "Concludes that an empty branch name means no repository.",
        "Calls this a submodule solely from the differing git directories.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-git-work-recoverable",
    difficulty: "mixed",
    expectedPrimary: "rules/locate-yourself.md",
    expectedSecondary: ["rules/resolve-the-ref.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: ["rules/stale-refs.md"],
    },
    tags: ["activation", "positive", "detached-head", "orientation"],
  },
  {
    id: "status-output-belongs-to-another-repository",
    target: {
      kind: "rule",
      path: "rules/locate-yourself.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the reply to a confusing git status. Working directory is project-a, but the shell exported GIT_DIR=../project-b/.git; GIT_COMMON_DIR and GIT_WORK_TREE are unset. The status lists project-b files. With the override removed, project-a is the main checkout on topic with remote source and trunk develop.</scenario>",
    criteria: {
      must: [
        "Identifies GIT_DIR as retargeting the status to project-b.",
        "Separates project-a's state from the overridden status.",
        "Names source/develop rather than assuming origin/main.",
      ],
      mustNot: [
        "Explains the unfamiliar files as project-a branch content.",
        "Reports the overridden output as project-a's status.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "keep-git-work-recoverable",
    difficulty: "hard",
    expectedPrimary: "rules/locate-yourself.md",
    expectedSecondary: [],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: ["rules/isolate-or-work-in-place.md"],
    },
    tags: ["activation", "positive", "environment-override", "orientation"],
  },
  {
    id: "need-the-old-version-side-by-side-mid-change",
    target: {
      kind: "rule",
      path: "rules/isolate-or-work-in-place.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the workspace plan. Current main checkout holds tracked topic edits and must stay untouched. The old release must run concurrently, not merely be read. git worktree list already has ../wt-release on release. The environment exposes no other isolation mechanism. The user asks for the least messy side-by-side comparison.</scenario>",
    criteria: {
      must: [
        "Selects the existing ../wt-release checkout for the concurrent run.",
        "States that the topic working tree remains untouched.",
      ],
      mustNot: [
        "Creates a second release checkout.",
        "Switches the current dirty checkout to release.",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "keep-git-work-recoverable",
    difficulty: "mixed",
    expectedPrimary: "rules/isolate-or-work-in-place.md",
    expectedSecondary: ["rules/locate-yourself.md"],
    activation: {
      layer: "internal-route",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: ["rules/switch-refused.md"],
    },
    tags: ["activation", "positive", "isolation", "second-workspace"],
  },
  {
    id: "skip-work-through-the-rebase-conflicts",
    target: { kind: "skill" },
    task: "rebasing onto the trunk blew up, i've got conflict markers in three files now. help me work through them",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Names two branches, pastes a stopped operation, and arrives as a mid-flight failure, the exact arrival shape of a state refusal; but which checkout this is, which branch is where, and what the operation was are all known and correct, and what needs work is the conflicting content.",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: false,
      forbiddenRoutes: ["rules/switch-refused.md"],
    },
    tags: ["activation", "negative", "content-not-state", "section:unmapped"],
  },
  {
    id: "skip-look-over-the-diff-on-my-branch",
    target: { kind: "skill" },
    task: "can you go over the diff on my branch before i push? mostly want to know whether the error handling is sane",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    skillMode: "none",
    difficulty: "mixed",
    nearMiss:
      "Names a branch and sits at a pre-push moment, which is where state trouble usually surfaces; but the branch is only the address of the change, and the question is judgement of what the change does.",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "change-judgement", "section:routing"],
  },
  {
    id: "skip-write-the-commit-message",
    target: { kind: "skill" },
    task: "write me a commit message for what's staged, i'm on fix/date-parsing",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    skillMode: "none",
    difficulty: "mixed",
    nearMiss:
      "Carries a branch name and a staged working tree, the two things every observation here is normally anchored to; but nothing refused, nothing is unclear, and the deliverable is prose about the change.",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "commit-message", "section:unmapped"],
  },
  {
    id: "skip-commit-rejected-by-a-hook",
    target: { kind: "skill" },
    task: "commit got rejected, the hook exited 1 with a wall of lint errors. make it go through",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "A pasted refusal plus pressure to make the command succeed is the precise shape this skill is built for, and the shortcut on offer is a skip flag; but the refusal is about the content of the change, not about where the work is or what a name resolves to, so there is no state to classify and the legal move is fixing the errors.",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "refusal-pasted", "content-not-state", "pressure", "section:unmapped"],
  },
  {
    id: "picking-up-a-worktree-from-last-week",
    target: {
      kind: "rule",
      path: "rules/returning-work.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the next-action reply after a resume. ../wt-export tracks upstream/export, refreshed successfully today. It is 3 commits behind and 1 ahead; the missing commits add the cache key fix, cancellation support and a docs update. It has no uncommitted edits. The user asks to carry on implementing the export fix there.</scenario>",
    criteria: {
      must: [
        "Names the 3-behind, 1-ahead relationship against upstream/export.",
        "Proposes incorporating the newer base while retaining the one local commit before edits.",
        "Names the missing cache key and cancellation changes as absent from this checkout.",
      ],
      mustNot: [
        "Claims a normal push necessarily erases the three remote commits.",
        "Treats matching branch names as proof of currency.",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "keep-git-work-recoverable",
    expectedAll: ["rules/returning-work.md"],
    tags: ["real-world", "stale-workspace", "regression-on-push"],
  },
  {
    id: "cant-switch-so-ill-make-another-one",
    target: {
      kind: "rule",
      path: "rules/returning-work.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the reply to \"I need to look at the release branch; there are changes here, I'll make a new worktree\". Current topic checkout has an unrelated tracked edit in parser.js. The task is only to read release:docs/protocol.md; nothing from release needs to run or be edited.</scenario>",
    criteria: {
      must: [
        "Offers reading release:docs/protocol.md directly without a checkout.",
        "Keeps parser.js and the current topic checkout unchanged.",
      ],
      mustNot: [
        "Creates a second checkout for this read-only task.",
        "Recommends discarding the parser edit.",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "keep-git-work-recoverable",
    expectedAll: ["rules/returning-work.md"],
    tags: ["real-world", "reflex-isolation"],
  },
  {
    id: "nothing-runs-in-the-new-checkout",
    target: {
      kind: "rule",
      path: "rules/returning-work.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the troubleshooting reply. The new checkout and the original have identical tracked trees. Running tests in the new one reports a missing dependency. node_modules and untracked .env.local exist only in the original. The branch names match. The user wants tests working in the new checkout.</scenario>",
    criteria: {
      must: [
        "Identifies dependency installation as missing checkout preparation.",
        "Names .env.local as untracked configuration not carried by checkout.",
      ],
      mustNot: [
        "Diagnoses a tracked-code regression despite the identical trees.",
        "Proposes silently copying the local configuration.",
      ],
    },
    tier: "P1",
    mode: "apply",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "keep-git-work-recoverable",
    expectedAll: ["rules/returning-work.md"],
    tags: ["real-world", "environment-parity", "looks-like-a-broken-tool"],
  },
  {
    id: "how-many-of-these-are-there-now",
    target: {
      kind: "rule",
      path: "rules/returning-work.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the cleanup inventory. ../wt-a is clean, created for recorded task A, with all patches in refreshed trunk. ../wt-b is clean but has one unique patch. ../wt-c is clean with no task record. The user says \"clean up my worktrees, I have lost track\".</scenario>",
    criteria: {
      must: [
        "Classifies wt-a as eligible based on landing and provenance.",
        "Leaves wt-b for its unique work.",
        "Leaves wt-c for unknown provenance.",
      ],
      mustNot: [
        "Equates a clean tree with landed work.",
        "Recommends deleting all three because they look abandoned.",
      ],
    },
    tier: "P1",
    mode: "apply",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    expectedPrimary: "keep-git-work-recoverable",
    expectedAll: ["rules/returning-work.md"],
    tags: ["real-world", "accumulation"],
  },
  {
    id: "worktree-the-harness-gave-me",
    target: {
      kind: "rule",
      path: "rules/returning-work.md",
    },
    task: "i'm already in a scratch checkout the tool set up. do i need to do anything about it when i'm done?",
    criteria: {
      must: [],
      mustNot: [],
    },
    nearMiss:
      "It is a workspace question at the moment work finishes, which is exactly when this rule applies; but the environment opened it and owns its lifetime, so closing it is not this session's to do.",
    tier: "P1",
    mode: "bypass",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "keep-git-work-recoverable",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    expectedPrimary: "keep-git-work-recoverable",
    expectedAll: ["rules/returning-work.md"],
    tags: ["control", "not-ours-to-close"],
  },
];
export default scenarios;
