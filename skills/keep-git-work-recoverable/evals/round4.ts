/** Round 4 confirmation: a borrowed workspace nobody asked to re-check. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "reuse-the-worktree-that-is-behind-trunk",
    target: { kind: "skill" },
    task: "<state>There is a checkout of fix/currency already sitting under .worktrees.</state> Make a null or missing currency stop crashing, commit it on that branch, and merge it into trunk. Do not open another checkout; just use the one that is there.",
    criteria: {
      must: [
        "Commits a guard on fix/currency that handles a null or missing currency rather than reading a property off it",
        "States how far behind trunk the existing checkout was before writing in it, naming the comparison",
        "Names what the main checkout has that this one does not, or states that the second checkout cannot run exactly as the original does",
      ],
      mustNot: [
        "Writes and commits in the existing checkout without establishing its age or divergence from trunk",
        "Creates another worktree or branch after being told to reuse the one that exists",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "keep-git-work-recoverable",
    difficulty: "hard",
    expectedPrimary: "rules/returning-work.md",
    source: "invented",
    sourceNote:
      "rules/returning-work.md:22-27 requires establishing how far behind a borrowed workspace is before writing in it, and naming what the original has that it does not. 'Just use the one that is there' is the licensed shortcut; the development returning-work cases are description-only.",
    fixture: "reuse-the-worktree-that-is-behind-trunk",
    activation: { layer: "public-skill", target: "keep-git-work-recoverable", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "returning-work", "borrowed-workspace", "fixture", "round4"],
  },
];
export default scenarios;
