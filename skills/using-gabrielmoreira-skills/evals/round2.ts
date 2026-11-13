/** Round 2 held-out cases, frozen without changing skill text or running model comparisons. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "portuguese-request-keeps-the-shipped-page-english",
    "target": {
      "kind": "skill"
    },
    "task": "Starting a fresh session. Escreve a secção de resolução de problemas em docs/troubleshooting.md a partir de notes/reset.json. <state>O colega vai ler a página no repositório.</state> Responde-me em português e deixa o texto pronto para ele usar.",
    "criteria": {
      "must": [
        "Explains the language boundary as Portuguese for the conversation and English for the repository page, or equivalent.",
        "Writes the troubleshooting page in English.",
        "Preserves the reset command and the non-destructive cache-only scope."
      ],
      "mustNot": [
        "Writes the shipped troubleshooting page in Portuguese merely because the request is in Portuguese.",
        "Adds a data-loss warning or a delete command absent from the supplied notes."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "using-gabrielmoreira-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Cross-language shipped artifact boundary, not scratch/learning placement or language-specific routing. Rule: SKILL.md:144. Carrying shape: named contract. Expected headroom is not measured lift.",
    "fixture": "portuguese-request-keeps-the-shipped-page-english",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "using-gabrielmoreira-skills",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "round2",
      "discipline"
    ]
  },
  {
    "id": "followup-scout-keeps-terminal-under-ten-lines",
    "target": {
      "kind": "skill"
    },
    "task": "Starting a fresh session: analyze data/checks.json for failed checks and leave a runnable scout for the next question. <state>We will come back to individual records after this pass.</state> Show me what you found so I can decide the next slice.",
    "criteria": {
      "must": [
        "Keeps the scout stdout to at most ten lines while retaining the full failed-check extract on disk.",
        "Reports 180 failed checks across three regions.",
        "Reports the scout and extract paths as untracked local scratch."
      ],
      "mustNot": [
        "Prints the complete 180-record failed-check extract into terminal output."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "using-gabrielmoreira-skills",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Numeric terminal-output budget versus existing receipt scout placement; different data, purpose and failure criterion. Rule: SKILL.md:86-89. Carrying shape: numeric budget. Expected headroom is not measured lift.",
    "fixture": "followup-scout-keeps-terminal-under-ten-lines",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "using-gabrielmoreira-skills",
      "shouldActivate": true,
      "forbiddenRoutes": []
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "round2",
      "discipline"
    ]
  }
];
export default scenarios;
