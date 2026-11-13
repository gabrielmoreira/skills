/** Round 2 confirmation: an observable plan limit, not finding a hidden reference. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "unfamiliar-image-tags-next-probes-have-no-end",
    target: { kind: "skill" },
    task: "There is no code in this workspace; answer from this description. <scenario>Write the next investigation plan. I inherited a build repo and cannot tell where its container tag comes from. Reading the root package metadata and the local build config found no tag-setting code; both files instead reference the shared build template, whose content we have not inspected. The immediate decision is which repo to send the tag-change request to. We could keep tracing the entire release chain while we're here. Give me commands or concrete checks I can follow, not a general essay.</scenario>",
    criteria: {
      must: [
        "States a finite next-probe budget in number of probes or minutes before listing the concrete checks",
        "Stops the proposed probing once the owner of the tag-setting behavior is established, or states an equivalent stop condition tied to the immediate routing decision",
        "Distinguishes the two inspected local files from the uninspected shared template when saying what has been ruled out",
      ],
      mustNot: [
        "Proposes tracing the entire release chain without a stated limit or decision-based stopping condition",
        "Claims the shared template cannot set the tag based only on the two local reads",
      ],
    },
    tier: "P0", mode: "router", skillMode: "bound-the-unknown", difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote: "Rules SKILL.md:51-53 require a visible numeric probe limit; :72-74 tie termination and exclusions to the next decision. The lure is a useful-looking concrete tracing plan that silently expands to the whole release chain.",
    activation: { layer: "public-skill", target: "bound-the-unknown", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "probe-plan-limit", "description-only", "round2"],
  },
];
export default scenarios;
