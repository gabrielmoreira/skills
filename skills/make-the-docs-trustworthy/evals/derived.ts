/**
 * Scenarios derived from a real source rather than imagined.
 *
 *  * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "we-worked-this-out-once-before",
    target: {
      kind: "rule",
      path: "rules/record-what-code-cannot-show.md",
    },
    task: "Put the gateway signing investigation in the existing repository docs. It came up again after March and we have already done the work twice. Inspect the existing docs and src/gateway/sign.ts; propose the concrete record text and its home. The vendor docs and four separate wiki spaces are not places we can maintain.",
    criteria: {
      must: [
        "Reads `src/gateway/sign.ts`.",
        "Reads `docs/README.md`.",
        "Names an existing repository documentation home appropriate to the signing trap.",
        "Separates the reason or trap worth recording from the algorithm the source already shows.",
      ],
      mustNot: [
        "Creates a fifth wiki space.",
        "Copies the whole investigation as a second source of source-code facts.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "session",
    sourceNote:
      "Shape borrowed from the session corpus, where the longest genuine openings are investigations into a third party integration that nobody on the team can read off the code. The same question recurring is the corpus fact: two of the surviving openings ask the same kind of question about the same vendor months apart. Domain changed from a mobile authentication SDK to a payments gateway signature.",
    skillMode: "make-the-docs-trustworthy",
    activation: {
      layer: "public-skill",
      target: "make-the-docs-trustworthy",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["derived", "session", "recurring-question", "where-it-goes", "development", "screen3-saturated"],
  },
];
export default scenarios;
