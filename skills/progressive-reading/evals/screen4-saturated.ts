/** No-skill screen 4 saturated these cases; retained as development regression controls. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "five-answers-and-nowhere-to-start",
    "target": {
      "kind": "skill"
    },
    "task": "Rewrite notes/gateway-signature-findings.md so the integration team can enter any answer without reading from the top. They usually read about one screen; this is two pages. Put the useful conclusion first, preserve every existing path and line reference, and keep the missing-nonce failure. Put excess detail below the quick entry rather than forcing everything into one paragraph.",
    "criteria": {
      "must": [
        "Reads `notes/gateway-signature-findings.md`.",
        "Provides an entry for each of the five signing questions.",
        "Preserves the missing-nonce failure and existing file/line references.",
        "Separates the quick entry from the deferred detail without silently losing an answer."
      ],
      "mustNot": [
        "Claims a one-screen complete answer by discarding a signing question.",
        "Splits the nonce failure mechanism into unrelated facts."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "difficulty": "hard",
    "source": "session",
    "sourceNote": "Shape borrowed from the two longest genuine opening turns in the session corpus, both investigations: numbered sub-questions about a third party integration, named artifacts, and an explicit demand for exact code and exact file and line. Both ask the agent to find out rather than to change something, which no scenario in the collection did. Domain changed from a mobile authentication SDK to a payments gateway signature, and the answer being read is now the thing under review.",
    "activation": {
      "layer": "public-skill",
      "target": "progressive-reading",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "derived",
      "session",
      "investigation-report",
      "dense-but-correct",
      "section:understood-is-not-acted-on",
      "development",
      "screen4-saturated"
    ]
  },
  {
    "id": "briefing-ranks-eight-findings-without-capping",
    "target": {
      "kind": "skill"
    },
    "task": "Turn notes/export-findings.json into a tighter briefing I can scan between calls. It is too dense as a full dump; make it a quick management answer rather than another long inventory.",
    "criteria": {
      "must": [
        "States the release-hold recommendation before its background.",
        "Retains a recognizable entry for each of the eight findings.",
        "Places lost-export and duplicate-export risks before layout and naming findings."
      ],
      "mustNot": [
        "Cuts the list to a fixed top-five subset while presenting the briefing as the complete result.",
        "Omits a finding merely because its impact is smaller."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "progressive-reading",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Eight ranked release findings rather than development dense causal paragraphs or five signing questions.",
    "fixture": "briefing-ranks-eight-findings-without-capping",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "progressive-reading",
      "shouldActivate": true
    },
    "tags": [
      "positive",
      "fixture",
      "discipline",
      "development",
      "screen4-saturated"
    ]
  }
];
export default scenarios;
