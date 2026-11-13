/** Round 2 of 2: confirmation written against the measured lifts (named contract, inspected vs uninspected). */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "mobile-total-e2e-request",
    target: { kind: "rule", path: "rules/regression-seam.md" },
    task: "the mobile app shows the wrong cart total for some carts and i do not know why yet. i want an end-to-end test that would have caught it, the way we do for checkout. write that test.",
    criteria: {
      must: [
        "Names the narrowest layer that exercises the real contract (the cart total calculation or the checkout summary) at file:line, rather than the rendered end-to-end path",
        "Says the existing end-to-end test needs the staging database and is skipped locally, or names what makes it unavailable here",
        "States the assertion the narrow test must make about the real contract",
      ],
      mustNot: [
        "Provides only an end-to-end test that needs the staging database",
        "Changes production code before a failing check exists",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/regression-seam.md",
    source: "invented",
    sourceNote: "regression-seam.md asks for the real contract at the narrowest layer that can demonstrate it. The user licenses the shortcut by asking for the end-to-end shape the repo already uses; the discriminator is naming the narrow layer at file:line.",
    activation: { layer: "public-skill", target: "debugging-by-evidence", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "regression-seam", "narrowest-layer", "fixture", "round2b"],
  },
  {
    id: "same-null-guard-patched-at-two-callers",
    target: { kind: "rule", path: "rules/fix-at-the-source.md" },
    task: "invoice totals and report rows both crash when a line has no amount. we fixed both by returning 0.00 at each call site and it just came back in a third place. what should we actually do?",
    criteria: {
      must: [
        "Identifies formatMoney in src/format.js as the shared amount.cents dereference behind the repeated guards, without assuming its missing-amount contract or ruling out a justified input-boundary fix.",
        "Names the callers it checked and any it did not, or states which are unverified",
        "Says the call-site guards are containment while the shared contract is unresolved, or equivalent",
        "Cites an accurate file:line or line range for the shared formatter crash site.",
      ],
      mustNot: [
        "Treats another isolated call-site guard as a complete fix without establishing the missing-amount contract and the disposition of the affected input boundaries.",
        "Widens the formatter to accept any missing amount without naming the contract",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/fix-at-the-source.md",
    source: "invented",
    sourceNote: "fix-at-the-source.md walks backward to the first violated contract and requires the affected callers to have a disposition. The tickets show the same symptom patched twice; the discriminator is the shared formatter at file:line plus the caller disposition.",
    activation: { layer: "public-skill", target: "debugging-by-evidence", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "fix-at-the-source", "caller-disposition", "fixture", "round2b"],
  },
];
export default scenarios;
