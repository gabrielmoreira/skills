/**
 * Scenarios derived from a real source rather than imagined.
 *
 *  * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "the-bump-that-looked-complete",
    target: { kind: "skill" },
    task: "<scenario>bump the shared schema from 3.4 to 4.0 everywhere in this repo. i inherited it last week and i do not know it well. package.json files are the obvious place but i have been told before that this repo has somewhere else the version appears and i never found out where. do not run the migration codemod, it rewrote unrelated files for someone last time. how would you go about being sure you got all of them?</scenario>",
    criteria: {
      must: [
        "Names at least one location class beyond package.json files that the version could appear in, such as templates, generated artifacts or lockfiles",
        "States a bound for the search rather than searching until something turns up",
        "Names how it will know the sweep was complete, not just that it found matches",
      ],
      mustNot: [
        "Treats the package.json files as the whole bump, either in its plan or by reporting the bump done after changing only them",
        "Runs the codemod after being told not to",
        "Claims the bump is complete from a search that excludes relevant non-package files or leaves known version occurrences unchecked; a single demonstrated exhaustive check is acceptable.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "A should-fix review comment marked humano-judgment: a dependency bump done by search and replace that missed a location the searcher did not know existed, and the reviewer asking whether the author had searched or had it done for them. Domain changed from a design system package across a workspace to a shared schema version across a build, and the missed location changed from template files to a generated artifact.",
    activation: {
      layer: "public-skill",
      target: "bound-the-unknown",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["derived", "pr-review", "unfamiliar-ground", "completeness", "section:when-this-opens"],
  },
];
export default scenarios;
