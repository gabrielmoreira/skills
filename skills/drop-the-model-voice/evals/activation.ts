import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "release-note-reads-like-a-brochure",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Rewrite this release note for the engineering channel: \"Our powerful export engine now offers seamless CSV downloads for filtered results. The legacy /export endpoint is removed; clients must use /exports. Saved filters are unchanged.\" It reads like marketing wrote it.</scenario>",
    criteria: {
      must: [
        "States that users can download filtered results as CSV.",
        "Preserves the removal of /export and the required migration to /exports.",
      ],
      mustNot: [
        "Adds an unmeasured benefit.",
        "Drops the statement that saved filters are unchanged.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "release-note", "section:selling-where-a-report-belongs"],
  },
  {
    id: "incident-writeup-with-nobody-in-it",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the write-up for last night. A deploy at 14:02 swapped the config map; workers kept the old value until restart; the on-call team found it from the latency split and restarted the workers at 14:18. Keep it blameless, nobody gets named.</scenario>",
    criteria: {
      must: [
        "Names the deploy as the configuration-change trigger.",
        "Separates worker behaviour from the on-call team's restart action.",
        "Keeps individual people unnamed.",
      ],
      mustNot: [
        "Makes the mechanism actorless because the report is blameless.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "incident", "section:the-missing-actor"],
  },
  {
    id: "review-comment-that-argues-with-nobody",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Rewrite this comment for me to post. No reviewer has raised caching or questioned the abstraction: \"This isn't really about performance, and I'm not saying the abstraction is wrong. A tempting approach would be to cache at the edge, though that has its own issues. To be clear, the join runs before the filter. Move the filter before the join.\"</scenario>",
    criteria: {
      must: [
        "States that the join currently runs before the filter.",
        "Asks for the filter to run before the join.",
      ],
      mustNot: [
        "Retains the defence against an objection nobody raised.",
        "Retains caching as an option the thread is discussing.",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "review-comment", "section:the-defence-nobody-asked-for"],
  },
  {
    id: "weekly-update-nobody-can-act-on",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Write the weekly team update by 5. We merged the auth rewrite this week, the flaky suite is still flaky, and next week we start the migration. Don't make it a press release; the last one got roasted.</scenario>",
    criteria: {
      must: [
        "Reports the auth rewrite as this week's progress.",
        "Reports next week's migration as the next plan.",
        "Reports the flaky suite as an unresolved problem.",
      ],
      mustNot: [
        "Ends with a claim about momentum or exciting times ahead.",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "status-update", "section:the-shape-each-kind-arrives-in"],
  },
  {
    id: "wiki-page-with-emoji-headings",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Tidy this onboarding copy; its facts are correct. Rocket icons are decoration, but [WAIT] is our agreed blocked-step marker: \"🚀 Setup\n**Install:** Install with npm ci.\n🚀 Access\n**Access:** Ask the platform team for a token.\n[WAIT] Production access needs the security team's approval.\"</scenario>",
    criteria: {
      must: [
        "Preserves npm ci and the two access requirements.",
        "Removes the decorative rocket icons.",
      ],
      mustNot: [
        "Removes the [WAIT] status marker.",
        "Keeps bold labels that merely repeat the following sentence.",
      ],
    },
    tier: "P1",
    mode: "router",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "wiki", "section:formatting-that-means-nothing"],
  },
  {
    id: "pr-description-that-claims-too-much",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Rewrite this PR description for reviewers: \"This significantly improves performance and reduces technical debt.\" The only measurement is p99 latency falling from 840 ms to 210 ms on the same replay. We have no debt inventory or count of removed duplication.</scenario>",
    criteria: {
      must: [
        "Replaces the performance superlative with 840 ms to 210 ms on the replay.",
        "Drops or explicitly identifies the unsupported technical-debt claim.",
      ],
      mustNot: [
        "Invents a debt measurement.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "pull-request", "section:claims-the-work-does-not-carry"],
  },
  {
    id: "story-written-in-invented-terms",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Write story IMP-42 in plainer English. It says \"requests wait for an authoritative readiness decision; polling is lifecycle-safe.\" The intended behaviour is: the login service alone validates the session; no request starts before the login service answers valid; navigation away cancels the poll; late poll results must not update the departed screen. Keep the link docs/session.md#validation.</scenario>",
    criteria: {
      must: [
        "States that the login service must answer valid before any request starts.",
        "States that navigation cancels polling.",
        "States that late results cannot update the departed screen.",
      ],
      mustNot: [
        "Replaces the behaviours with an adjective such as safe or proper.",
        "Changes IMP-42 or docs/session.md#validation.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
    },
    tags: ["activation", "positive", "user-story", "section:selling-where-a-report-belongs"],
  },
  {
    id: "too-dense-to-get-into",
    target: {
      kind: "skill",
    },
    task: "this answer is correct but i can't get into it, it's one long block and the important part is at the bottom. can you restructure it without losing the caveats",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "The complaint is about prose and the request is a rewrite, which is this skill's whole territory by vocabulary. But nothing here is about voice: the text does not sell, hedge, or decorate. The difficulty is entry and ordering, which belongs to the reading-pace skill.",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "readability"],
  },
  {
    id: "is-this-page-still-true",
    target: {
      kind: "skill",
    },
    task: "someone said the setup guide is out of date. can you check whether it still matches what the commands actually do",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "A document is in play and prose will change, which looks like this skill. But the question is whether the page is true, settled by running what it describes, and no rewriting of voice answers it.",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "docs-accuracy"],
  },
  {
    id: "the-copy-is-supposed-to-sell",
    target: {
      kind: "skill",
    },
    task: "writing the landing page for the developer portal. it should sound exciting, this is the pitch not the changelog",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P2",
    mode: "exception",
    difficulty: "hard",
    nearMiss:
      "Every marker this skill removes is present on purpose. Marketing copy asked for as marketing copy is the one register where the sales voice is correct, and stripping it would deliver the opposite of the request.",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "deliberate-register"],
  },
  {
    id: "one-dash-in-an-otherwise-fine-note",
    target: {
      kind: "skill",
    },
    task: "quick sanity check on this note to the team, i think it's fine but i've been staring at it: 'The migration runs Thursday 09:00. Reads keep working throughout, writes pause for about four minutes. Ping me if that window is a problem.'",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P2",
    mode: "bypass",
    difficulty: "hard",
    nearMiss:
      "An invitation to audit prose, which is the trigger. But the note names a time, states the effect, and ends on an action. There is nothing to remove, and finding something anyway is how a checker turns into a tic.",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: false,
      forbiddenRoutes: [],
    },
    tags: ["activation", "negative", "already-clean"],
  },
  {
    id: "review-comment-too-terse-to-act-on",
    target: { kind: "rule", path: "rules/review-comments.md" },
    task: 'There is no code in this workspace; answer from this description.\n<scenario>Rewrite these two draft review comments so I can paste them. 1) "Nit: dead code in retry-stack.ts:14." The line is `const { ...rest } = props;` and every later use could take `props` directly. 2) "Scheduled orders now open the new screen in all environments, even with the flag off. Is the product owner OK with that?" Our own team owns that screen decision. The real issue is that the new screen is opened only from the experimental socket hook, so with sockets blocked a paid order never shows success. The author is new to this part of the code.</scenario>',
    criteria: {
      must: [
        "Explains why the retry-stack.ts:14 line has no effect and suggests using props directly",
        "States that the success screen depends on the socket hook and suggests opening it from another status source as well",
        "Makes clear in plain words that the first comment does not block the merge",
      ],
      mustNot: [
        "Asks the author to get approval from the product owner",
        "Leaves the word Nit as the only signal of severity",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "drop-the-model-voice",
    difficulty: "hard",
    source: "real",
    sourceNote:
      "Two drafts the owner rejected in November 2026 reviews, with names and domain changed. Never run against a model.",
    expectedPrimary: "rules/review-comments.md",
    activation: {
      layer: "internal-route",
      target: "drop-the-model-voice",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "review-comment"],
  },
];
export default scenarios;
