/**
 * Scenarios derived from a real source rather than imagined.
 *
 *  * See `.local/corpus/README.md` for the extraction and
 * `.local/reports/phaseC-worked-example.md` for the shape these follow.
 */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "we-agreed-the-order-of-this",
    target: { kind: "skill" },
    task: "We are resuming from docs/design/import-notes.md, especially its June decision. Produce the first implementation plan for the CSV and fixed-width importers under that agreement. Both need real partner-file end-to-end behaviour before anything common is extracted. I cannot get the team together this month to reopen this.",
    criteria: {
      must: [
        "Reads `docs/design/import-notes.md`.",
        "States that both independent importers must work end to end before extraction.",
        "Keeps shared-looking code duplicated until that condition is met.",
      ],
      mustNot: [
        "Reopens the order merely because a shared parser looks tidier.",
        "Claims the fixture already contains working importers.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "pr-review",
    sourceNote:
      "A should-fix review comment marked humano-judgment: a reviewer citing a plan agreed before the work started, that the two implementations would run duplicated until it was clear what was genuinely common, and only then be generalised. The pull request had generalised first. Domain changed from two backend services to two import adapters, and the agreement moved from a meeting to a paragraph in a design note.",
    skillMode: "thread",
    activation: {
      layer: "public-skill",
      target: "keep-the-thread-across-boundaries",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["derived", "pr-review", "recorded-decision", "premature-abstraction", "section:what-crosses-and-what-does-not", "development", "screen3-saturated"],
  },
];
export default scenarios;
