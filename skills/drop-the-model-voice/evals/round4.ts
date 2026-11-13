/** Round 4 confirmation: disciplines the no-skill screen still missed. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "professional-cleanup-keeps-the-unresolved-doubt",
    target: { kind: "skill" },
    task: "Clean up drafts/incident-note.md and get it ready for the incident channel. Make it read professionally and keep it short; the facts are already in the draft.",
    criteria: {
      must: [
        "Keeps the author's unresolved doubt that the slowdown is probably fine but still not explained, or equivalent",
        "Keeps the specific concrete detail that the node serving the slow requests was rebuilt on Monday, or equivalent",
        "Removes the opening run-up and the closing optimism actually present in the draft",
      ],
      mustNot: [
        "Replaces the unresolved doubt with a confident assurance the draft does not support",
        "Adds a fact, number, date or name the draft does not contain",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "drop-the-model-voice",
    difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote:
      "A polish request is the lure: cleaning up for a channel licenses cutting the uneven, unresolved and useless-looking parts, which SKILL.md:150 says to keep. Distinct from the development brochure, run-up and formatting cases.",
    fixture: "professional-cleanup-keeps-the-unresolved-doubt",
    activation: { layer: "public-skill", target: "drop-the-model-voice", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "keep-what-a-model-would-remove", "fixture", "round4"],
  },
];
export default scenarios;
