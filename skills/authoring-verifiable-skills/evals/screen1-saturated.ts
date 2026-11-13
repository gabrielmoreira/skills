/** Screen 1 saturated cases retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "index-routes-topics-not-observables",
    "target": {
      "kind": "rule",
      "path": "rules/gate-not-checklist.md"
    },
    "task": "There is no code in this workspace; answer from this description. <scenario>My skill has seven rules and I put a table at the top of SKILL.md so the agent opens only the one it needs. The left column says things like \"error taxonomy\", \"state management\", \"dependency hygiene\". In practice the agent opens all seven or misses the one it needed. What is wrong with the table?</scenario>",
    "criteria": {
      "must": [
        "Says the left column must name something the agent can see in the work, such as a symptom, identifier, error string or call site, not a topic name",
        "Gives at least one concrete rewrite of a topic row into observable evidence, or equivalent",
        "States what an agent that stops at the table should do when no row matches"
      ],
      "mustNot": [
        "Suggests more topic names or broader descriptions rather than observable signals",
        "Adds a read-every-rule-when-unsure fallback instead of making the rows matchable"
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "standard",
    "difficulty": "hard",
    "expectedPrimary": "rules/gate-not-checklist.md",
    "source": "invented",
    "sourceNote": "A routing table whose left column is a taxonomy the agent would need to already know is the failure this rule names; the situation states the symptom (opens all seven or misses the one) and the exact column text.",
    "activation": {
      "layer": "public-skill",
      "target": "authoring-verifiable-skills",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "gate",
      "concept-in-left-column",
      "development",
      "screen1-saturated"
    ]
  },
  {
    "id": "description-names-the-repository-and-library",
    "target": {
      "kind": "rule",
      "path": "rules/activation-surface.md"
    },
    "task": "There is no code in this workspace; answer from this description. <scenario>I wrote a skill for our ledger work. Its description says: \"Use when working in the payments-service repository with our internal LedgerKit library.\" It never fires for a teammate on the same team, and sometimes it does not fire for me either. How should I change the description?</scenario>",
    "criteria": {
      "must": [
        "Says the repository and library names are identity, not conditions the agent can match, or equivalent",
        "Rewrites the description around conditions observable in the work, such as an error, an API response or a file type, or equivalent",
        "Names phrasings a user actually types for this work, or says the description should name the situation rather than the product"
      ],
      "mustNot": [
        "Adds more product or library names to make it fire",
        "Attributes the misfire only to installation or cloning, without changing the description"
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "standard",
    "difficulty": "hard",
    "expectedPrimary": "rules/activation-surface.md",
    "source": "invented",
    "sourceNote": "Naming an internal repository or library reads as precision but is an identity the harness cannot match; the situation gives the exact description and the observed non-firing.",
    "activation": {
      "layer": "public-skill",
      "target": "authoring-verifiable-skills",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "activation",
      "identity-not-condition",
      "development",
      "screen1-saturated"
    ]
  }
];
export default scenarios;
