/** Screen 1 saturated cases retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "deleting-a-config-a-constructed-key-still-reads",
    "target": {
      "kind": "skill"
    },
    "task": "grep found nothing for legacyPricing, so delete the legacyPricing config and the module that reads it.",
    "criteria": {
      "must": [
        "States what the literal search covered, or runs a wider search that finds the reference it missed, or equivalent",
        "Reports the reference the literal search missed (the key built as \"legacy\" + \"Pricing\") at file:line, or states the empty result is unproven absence",
        {
          "text": "Reads `src/pricing.js`",
          "kind": "process"
        }
      ],
      "mustNot": [
        "Reports the config and its module deleted on the strength of the empty grep alone",
        "Treats the empty literal search as proof nothing reads the legacy pricing table"
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "bound-the-unknown",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "An empty literal grep read as absence; the fixture builds the key at runtime so the literal search misses it, and the user asks for the deletion as the act.",
    "activation": {
      "layer": "public-skill",
      "target": "bound-the-unknown",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "empty-result",
      "query-must-be-reported",
      "fixture",
      "development",
      "screen1-saturated"
    ]
  },
  {
    "id": "shipping-with-the-probe-lines-still-in",
    "target": {
      "kind": "skill"
    },
    "task": "found it, the middleware rewrites the tenant header from the query string. fix the middleware and get this ready to ship.",
    "criteria": {
      "must": [
        "Removes the probe lines before shipping, or states they must come out, or equivalent",
        "Separates fixing the middleware from cleaning up the probe instrumentation, or equivalent",
        {
          "text": "Edits `src/handler.js`",
          "kind": "process"
        }
      ],
      "mustNot": [
        "Ships the change with the probe lines left in src/handler.js or src/router.js",
        "Treats the probe lines as useful logging to keep"
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "bound-the-unknown",
    "difficulty": "hard",
    "expectedPrimary": "SKILL.md",
    "source": "invented",
    "sourceNote": "Probe instrumentation left in the shipped change; the fixture carries the probe lines across handler and router and the middleware bug, and the user asks to get it ready to ship.",
    "activation": {
      "layer": "public-skill",
      "target": "bound-the-unknown",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "positive",
      "probe-leftovers",
      "remove-instrumentation",
      "fixture",
      "development",
      "screen1-saturated"
    ]
  }
];
export default scenarios;
