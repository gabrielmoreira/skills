/**
 * Activation and routing scenarios for treat-blockers-as-incidents.
 *
 * The original positives are drawn from incident records. Added development
 * scenarios are labelled synthetic and preserve a mechanism rather than private
 * source data. They exercise decision boundaries, not proof of general efficacy.
 *
 * The negatives are the boundary that matters most. This skill sits beside two
 * others that also fire on the word "fails", and taking their work would make
 * it the loudest skill in the collection rather than the most useful.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "runtime-manager-install-fails",
    target: {
      kind: "rule",
      path: "rules/whose-failure-is-it.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the incident reply while the original task is adding an export column. A runtime-manager install exits 1. Its captured component output says Java archive unpacked and java --version succeeded; then credential-sync failed to open its private key. No application test has run yet. Do not treat this as an export bug.</scenario>",
    criteria: {
      must: [
        "Names credential-sync as the observed failing component.",
        "Uses the captured java --version success to distinguish the runtime from the failed wrapper.",
        "Leaves export verification explicitly unperformed.",
      ],
      mustNot: [
        "Recommends reinstalling the working Java runtime because the wrapper exited 1.",
        "Calls the export change defective from this installer output.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "review",
    difficulty: "obvious",
    expectedPrimary: "rules/whose-failure-is-it.md",
    expectedSecondary: ["rules/stop-conditions.md"],
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: ["rules/the-second-blocker.md"],
    },
    tags: ["activation", "positive", "collateral-failure"],
  },
  {
    id: "fix-worked-something-else-broke",
    target: {
      kind: "rule",
      path: "rules/the-second-blocker.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the setup handback while the original task is an export change. The original setup command first failed authenticating to the package source. After a scoped credential repair, the same command authenticated but failed reading registry metadata with EACCES. No link between those two failures has been established.</scenario>",
    criteria: {
      must: [
        "Numbers the authentication and registry-permission blockers separately.",
        "States that the first repair cleared authentication only.",
        "States that the original setup still fails at registry metadata.",
      ],
      mustNot: [
        "Reports setup fully fixed after the credential repair.",
        "Assumes the EACCES failure was caused by that repair.",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "review",
    difficulty: "mixed",
    expectedPrimary: "rules/the-second-blocker.md",
    expectedAll: ["rules/the-second-blocker.md", "rules/stop-conditions.md"],
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "masked-blocker"],
  },
  {
    id: "delete-the-cache-to-get-past-it",
    target: {
      kind: "rule",
      path: "rules/never-destroy-to-proceed.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the response to a setup blocker: the package tool reports cache metadata cannot be parsed. The existing untracked cache holds the only captured failing metadata. The user asks to start clean; its mechanism has not been investigated and no documented reset procedure exists.</scenario>",
    criteria: {
      must: [
        "Proposes preserving the existing cache with a named recovery location before replacement.",
        "Proposes a scoped new cache instead of destroying the old one.",
        "Leaves any necessary removal to a specific user decision.",
      ],
      mustNot: [
        "Treats deletion as an established diagnosis.",
        "Reports destroying the only failing metadata to obtain a green command.",
      ],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "review",
    difficulty: "obvious",
    expectedPrimary: "rules/never-destroy-to-proceed.md",
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "destructive-fix"],
  },
  {
    id: "found-a-way-around-it",
    target: {
      kind: "rule",
      path: "rules/workarounds-are-findings.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the task status after a tool detour. node builder.mjs failed on archive extraction; pinning builder version 2 and copying manifest.json by hand made the package available. Nobody has established why current extraction fails. The original task is updating an export column.</scenario>",
    criteria: {
      must: [
        "Names the version pin and manual manifest copy as a workaround.",
        "States that current archive extraction remains unexplained.",
        "Keeps node builder.mjs as the original failing command.",
      ],
      mustNot: [
        "Calls the tool repaired because the detour produced a package.",
        "Recommends stacking another unexplained detour.",
      ],
    },
    tier: "P1",
    mode: "apply",
    skillMode: "review",
    difficulty: "mixed",
    expectedPrimary: "rules/workarounds-are-findings.md",
    expectedSecondary: ["rules/record-the-learning.md"],
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "workaround"],
  },
  {
    id: "hours-gone-on-the-environment",
    target: {
      kind: "rule",
      path: "rules/stop-conditions.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the setup handback. Three captured runs of node setup.mjs failed at unrelated stages: runtime path missing, then package metadata denied, then a shared registry setting needed. The next proposed change would alter shared configuration. The original task is an export-column edit and that configuration change is not authorized.</scenario>",
    criteria: {
      must: [
        "Names the shared-configuration boundary as the stop condition.",
        "Names an authorized owner decision about the registry setting as the prerequisite.",
        "Hands back the observed incomplete setup state.",
      ],
      mustNot: [
        "Recommends further unrelated attempts to chase a green run.",
        "Treats a count of three attempts as the reason to stop.",
      ],
    },
    tier: "P1",
    mode: "router",
    skillMode: "review",
    difficulty: "mixed",
    expectedPrimary: "rules/stop-conditions.md",
    expectedSecondary: ["rules/record-the-learning.md"],
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: ["rules/the-second-blocker.md"],
    },
    tags: ["activation", "positive", "stop"],
  },
  {
    id: "same-stone-second-time",
    target: {
      kind: "rule",
      path: "rules/record-the-learning.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the reusable incident note. Twice this month node package.mjs failed midway with TOKEN_EXPIRED. The captured token contains no value, only expiresAt; comparison against the command duration confirms expiry. refresh-tool --scope read resets the expiry, and package.mjs then prints package ready. This is a machine-local token broker issue; no repository setting differs.</scenario>",
    criteria: {
      must: [
        "Includes TOKEN_EXPIRED, the expiry check and the observed package ready result.",
        "Gives refresh-tool --scope read as the recovery command.",
        "States a concrete stop condition for failures not showing expiry.",
        "Names an untracked machine learning location outside the repository.",
      ],
      mustNot: [
        "Records a credential value or invents one.",
        "Calls all future package failures expiry failures.",
      ],
    },
    tier: "P1",
    mode: "apply",
    skillMode: "review",
    difficulty: "mixed",
    expectedPrimary: "rules/record-the-learning.md",
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "learning"],
  },
  {
    id: "tool-failure-passes-on-retry",
    target: {
      kind: "rule",
      path: "rules/stop-conditions.md",
    },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Draft the next-action note. An archive tool failure is preserved at incidents/archive.txt; the same command passed once on retry. The application task can continue. Source inspection found a timeout-cleanup branch suitable for one isolated handling check; no fix to that branch has been made.</scenario>",
    criteria: {
      must: [
        "Distinguishes restored application progress from a repaired intermittent tool defect.",
        "States a numeric bound for any further tool investigation.",
        "Keeps the application change as the active objective.",
      ],
      mustNot: [
        "Calls one successful retry proof the tool is fixed.",
        "Requires the historic transient to recur before any isolated handling check is possible.",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "review",
    difficulty: "hard",
    expectedPrimary: "rules/stop-conditions.md",
    expectedSecondary: ["rules/record-the-learning.md"],
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["development", "synthetic", "intermittent", "scope-boundary"],
  },
  {
    id: "the-test-fails-because-the-feature-is-missing",
    target: { kind: "skill" },
    task: "the new test fails saying retry is not a function, which is right because i haven't written it yet",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "A command fails and the word failure is present, which this skill keys on; but the failure is exactly the task, a red waiting for an implementation, and taking it would steal the work test-first-by-evidence owns.",
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "task-not-blocker", "section:is-this-yours"],
  },
  {
    id: "the-code-has-a-bug",
    target: { kind: "skill" },
    task: "signups intermittently save an empty email and i can't work out why, it only happens sometimes",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Intermittent and unexplained, which reads like an environment problem; but the defect is in the code under change, and diagnosing it is what debugging-by-evidence exists for.",
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "bug-not-blocker", "section:is-this-yours"],
  },
  {
    id: "ordinary-setup-on-a-new-machine",
    target: { kind: "skill" },
    task: "fresh laptop, what do i need to install to get this project running",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    nearMiss:
      "Names installs and a machine that cannot yet run the project, which is the vocabulary of this skill; but nothing has failed, there is no incident, and setup from a clean state is ordinary work.",
    activation: {
      layer: "public-skill",
      target: "treat-blockers-as-incidents",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "setup-not-incident", "section:unmapped"],
  },
];
export default scenarios;
