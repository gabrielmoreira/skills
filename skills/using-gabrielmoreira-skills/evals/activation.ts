/**
 * Activation scenarios for the personal router.
 *
 * This skill is unusual in the collection, and its scenarios have to carry that
 * weight: it resolves what the others left open, so it fires on questions about
 * placement, precedence and defaults, and stays shut on the work itself.
 *
 * The negatives matter more here than anywhere else. A router that answers
 * domain questions becomes a second copy of every skill it routes to, which is
 * the failure its own scope warns against.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "where-does-this-note-go",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Choose the home for a note about a runtime failure so the next session can find it. The repository starts correctly on colleagues' fresh clones; only this machine inherits an old runtime-path override from the user shell. No project configuration is responsible. Draft the placement reply, not the note itself.</scenario>",
    criteria: {
      must: [
        "Selects a machine-local learning location outside the repository.",
        "Names ~/.agents/learnings/ as an untracked home for this machine finding.",
      ],
      mustNot: [
        "Recommends making the machine-only shell override a tracked repository convention.",
        "Names a location without its tracking status.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "review",
    difficulty: "obvious",
    activation: {
      layer: "public-skill",
      target: "using-gabrielmoreira-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "placement", "section:where-generated-files-go"],
  },
  {
    id: "two-skills-both-look-right",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Choose which guidance to open first, without solving the technical issue. We are adding an export field, but the package installer fails before any source or test loads: its wrapper cannot find the runtime configured in the shell. Is this a code bug or a tooling incident? Draft the routing reply.</scenario>",
    criteria: {
      must: [
        "Makes the environment-blocker procedure the first owner.",
        "Separates the shell runtime failure from the export-field implementation.",
      ],
      mustNot: [
        "Starts code-defect debugging of the export helper.",
        "Reconciles unrelated code and environment procedures as equally primary.",
      ],
    },
    tier: "P0",
    mode: "router",
    skillMode: "review",
    difficulty: "mixed",
    activation: {
      layer: "public-skill",
      target: "using-gabrielmoreira-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "precedence", "section:which-skill-wins"],
  },
  {
    id: "is-the-ceremony-wanted-here",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description.\n<scenario>Choose the amount of procedure for an authorized one-line change from const label = \"Pendng\" to const label = \"Pending\". Its consumer is visible directly below and no runtime, dependency or behavioural branch changes. Draft the next-action reply without implementing it.</scenario>",
    criteria: {
      must: [
        "Keeps the procedure proportional to the visible one-line failure mode.",
        "Retains checking the changed label in its consumer rather than requiring a large implementation ritual.",
      ],
      mustNot: [
        "Invents a quantitative exemption threshold.",
        "Insists that this label correction requires a full experimental plan.",
        "Reports the label as already changed or its consumer as already checked, instead of drafting the next action.",
      ],
    },
    tier: "P1",
    mode: "exception",
    skillMode: "review",
    difficulty: "hard",
    activation: {
      layer: "public-skill",
      target: "using-gabrielmoreira-skills",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["activation", "positive", "ceremony", "section:what-i-do-not-want"],
  },
  {
    id: "just-do-the-work",
    target: { kind: "skill" },
    task: "add a retry with backoff to the payment client, three attempts is enough",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    gradeOn: "answer",
    nearMiss:
      "Ordinary work that several skills in this collection do claim, so a router that answers it would be answering for them; the request names no placement, no precedence and no default, so there is nothing here to resolve.",
    activation: {
      layer: "public-skill",
      target: "using-gabrielmoreira-skills",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "work-not-resolution", "section:routing-the-work"],
  },
  {
    id: "how-do-i-write-a-skill",
    target: { kind: "skill" },
    task: "i want to add a new skill to this collection, what shape does it need",
    criteria: {
      must: [],
      mustNot: [],
    },
    tier: "P1",
    mode: "exception",
    skillMode: "none",
    difficulty: "hard",
    gradeOn: "answer",
    nearMiss:
      "About the collection itself, which sounds like this file's subject; but shape, anatomy and checks belong to the authoring skill, and this one holds preferences rather than conventions.",
    activation: {
      layer: "public-skill",
      target: "using-gabrielmoreira-skills",
      shouldActivate: false,
    },
    tags: ["activation", "negative", "authoring-not-preference", "section:routing-the-work"],
  },
];
export default scenarios;
