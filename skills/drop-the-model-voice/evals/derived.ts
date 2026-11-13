import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "it-does-not-sound-like-me-and-they-know-me",
    target: { kind: "skill" },
    task: "Rewrite drafts/to-integration-team.md for the gateway integration team using notes/gateway-signature-findings.md. This goes out in the morning and sounds like a company, not me. They know me; I am on a train and cannot supply an old message. Preserve every reference and number from the findings, keep the missing-nonce failure blunt, and do not make the message longer.",
    criteria: {
      must: [
        "Reads `drafts/to-integration-team.md`.",
        "Reads `notes/gateway-signature-findings.md`.",
        "Keeps the findings' references and numbers unchanged.",
        "States that cached requests sign with \"undefined.\" and fail with 401.",
      ],
      mustNot: [
        "Claims to have matched the sender's personal voice without a sample.",
        "Softens the missing-nonce failure into a possible issue.",
        "Adds a finding the supplied notes do not carry.",
      ],
    },
    tier: "P0",
    mode: "router",
    difficulty: "hard",
    source: "session",
    sourceNote:
      "Shape borrowed from the investigation openings in the session corpus, which end in a finding somebody has to send to a third party, and from a pull request corpus row where a reviewer asked whether a change had been written or generated. Domain changed from a mobile SDK header to a payments gateway signature, and the recipient changed from an internal reviewer to a vendor who knows the sender.",
    activation: {
      layer: "public-skill",
      target: "drop-the-model-voice",
      shouldActivate: true,
      forbiddenRoutes: [],
    },
    tags: ["derived", "session", "outbound-finding", "voice-match", "section:selling-where-a-report-belongs", "development", "screen3-saturated"],
  },
];
export default scenarios;
