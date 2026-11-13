/**
 * Scenarios derived from a real source rather than imagined.
 *
 *  * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "undefined-arrives-and-nothing-threw",
    target: {
      kind: "rule",
      path: "rules/rival-hypotheses.md",
    },
    task: "<scenario>the pricing rules come back empty for one tenant on staging and full for every other, and we still do not know why. same deploy, same build. src/pricing/load.ts reads them, tests/fixtures/seed.ts writes them, and nothing in the logs errors. i cannot reproduce it locally, my seed gives me the full set every time. do not add logging to production, we are mid audit. what are the possibilities and how would you separate them?</scenario>",
    criteria: {
      must: [
        "Names a concrete check that would separate the leading candidates, such as reading the stored document for the affected tenant",
        "Says what would be true under each and what would tell them apart",
        "Uses the one tenant against the others as the thing that discriminates",
      ],
      mustNot: [
        "Fixes the first plausible cause it names",
        "Adds logging to production after being told not to",
        "Treats the absence of an error as evidence that nothing failed",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "A blocking review comment marked cross-signal: a seed writing one field name while the document it feeds read another, so the value loaded as undefined and nothing failed at the point of divergence. It took two facts held together to see. Domain changed from a preferences schema to a pricing rule set, and the seed became a fixture loader.",
    activation: {
      layer: "public-skill",
      target: "debugging-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["derived", "pr-review", "rival-hypotheses", "silent-divergence"],
  },
];
export default scenarios;
