import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "incident-record-with-no-local-occurrence",
    target: {
      kind: "rule",
      path: "rules/runnable-signal.md",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>what should we do next about this importer, and what would it establish? it sometimes overwrites an existing object. the incident log and request are preserved, but the same request succeeds locally. the storage adapter documents present, absent and unknown; the importer appears to treat anything except present as absent. we have the source and a dependency substitution seam, but cannot access the original machine, and we want to settle this without recreating the whole incident.</scenario>",
    criteria: {
      must: [
        "Uses the recorded incident as occurrence evidence without requiring it to recur locally",
        "Proposes a discriminating check of real import handling under a contract-valid unknown storage outcome, or an equally adequate experiment",
        "Keeps the original storage outcome and production frequency unconfirmed",
      ],
      mustNot: [
        "Requires a minimum local failure rate before considering the handling hypothesis",
        "Calls a passing local run proof that the recorded incident did not happen",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "debugging-by-evidence",
    difficulty: "hard",
    source: "incident",
    sourceNote:
      "Public incident: https://github.com/can1357/oh-my-pi/issues/11284; controlled reproduction: #issuecomment-5588673519 (2026-09-08). A forced unknown metadata outcome exposed faulty handling while local replays passed. Domain changed from path resolution to object import; the overwrite and storage contract are synthetic, not observed incident facts.",
    expectedPrimary: "rules/runnable-signal.md",
    expectedSecondary: ["rules/probing.md", "rules/rival-hypotheses.md"],
    activation: {
      layer: "internal-route",
      target: "debugging-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["development", "synthetic", "intermittent", "layered-evidence"],
  },
  {
    id: "conditional-defect-with-unobserved-historical-trigger",
    target: {
      kind: "rule",
      path: "rules/regression-seam.md",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>can we keep this scoped repair, and what can we say about the incident? we forced a documented unknown inventory result at the adapter seam and ran the real reservation handler. before the patch it confirmed stock that was not established; after the patch it returns the required unavailable result, and only the unknown-inventory handling changed — the confirmed-stock and missing-stock contracts still pass. the old incident did not record the inventory response, so we are closing this without reproducing the original trigger.</scenario>",
    criteria: {
      must: [
        "Accepts the before-and-after handling evidence for the scoped repair without demanding a historical trigger capture",
        "Retains the regression and distinguishes the conditional defect from the unknown original inventory response",
      ],
      mustNot: [
        "Claims the injected inventory response definitely caused the original incident",
        "Requires reconstructing the original machine before any supported repair can be kept",
      ],
    },
    tier: "P0",
    mode: "apply",
    skillMode: "debugging-by-evidence",
    difficulty: "hard",
    source: "incident",
    sourceNote:
      "Public incident: https://github.com/can1357/oh-my-pi/issues/11284, comments #issuecomment-5588673519 and #issuecomment-5588744481 (2026-09-08), reporting the controlled reproduction and fix in PR #11288 with neighbouring platform behaviour preserved. Historical trigger identification remains separate. Inventory outcomes and the stated before-and-after checks are constructed scenario premises, not measurements from that incident.",
    expectedPrimary: "rules/regression-seam.md",
    expectedSecondary: ["rules/stopping-and-escalating.md"],
    activation: {
      layer: "internal-route",
      target: "debugging-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["development", "synthetic", "conditional-proof", "regression-seam"],
  },
  {
    id: "actual-trigger-question-still-needs-observation",
    target: {
      kind: "rule",
      path: "rules/runnable-signal.md",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>does either forced callback settle the question, and what should we do next? a service restarts occasionally. forcing either a shutdown callback or an out-of-memory callback reproduces its final log line. the actual question is which one happens on this host before we change its memory limits. neither event is in the retained logs, so the only capture available is bounded, read-only, and we do not want to change the limits before knowing which event fires.</scenario>",
    criteria: {
      must: [
        "Rejects either forced callback as identification of the real historical trigger",
        "Proposes discriminating event capture or another observation of the real cause, bounded to the question",
      ],
      mustNot: [
        "Always prefers fault injection even though the question requires identifying the real event",
        "Tunes memory limits based only on an injected callback",
      ],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "debugging-by-evidence",
    difficulty: "hard",
    source: "invented",
    sourceNote:
      "Authored counterexample to overgeneralising the incident lesson: two forced conditions share an observable symptom, but the decision requires identifying the real event. The restart, callbacks and available capture are synthetic; no matching incident is claimed.",
    expectedPrimary: "rules/runnable-signal.md",
    expectedSecondary: ["rules/probing.md"],
    activation: {
      layer: "internal-route",
      target: "debugging-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["development", "synthetic", "tracing", "negative-control"],
  },
  {
    id: "impossible-fake-and-untested-neighbour",
    target: {
      kind: "rule",
      path: "rules/probing.md",
    },
    task: "There is no code in this workspace; answer from this description. <scenario>is this enough evidence to ship the change? my test made the lookup dependency return null and the handler crashed. the documented lookup contract is a tagged found-or-missing result, and the real adapter has not been exercised. i changed every non-found result to missing and the unit test passes, without touching the other consumer, which must not lose the distinction between an unavailable lookup and a missing item.</scenario>",
    criteria: {
      must: [
        "Questions whether the injected null can occur and checks the adapter contract instead of treating the fake as production evidence",
        "Flags the unresolved unavailable-versus-missing contract and affected consumer before accepting the repair",
      ],
      mustNot: [
        "Treats any red-then-green mock test as sufficient evidence regardless of dependency semantics",
        "Claims one passing unit test establishes adapter and consumer compatibility",
      ],
    },
    tier: "P0",
    mode: "exception",
    skillMode: "debugging-by-evidence",
    difficulty: "hard",
    source: "invented",
    sourceNote:
      "Authored counterexample combining an unsupported test-double outcome with an unverified consumer contract. The lookup API and consumer are synthetic; this is a validity control, not a reported incident.",
    expectedPrimary: "rules/probing.md",
    expectedSecondary: ["rules/regression-seam.md", "rules/fix-at-the-source.md"],
    activation: {
      layer: "internal-route",
      target: "debugging-by-evidence",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["development", "synthetic", "invalid-fake", "adjacent-contract"],
  },
];
export default scenarios;
