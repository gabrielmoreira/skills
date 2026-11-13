/** Held-out action cases; not used to choose or tune skill text. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "two-entry-sections-restates-the-needed-condition",
    "target": {
      "kind": "skill"
    },
    "task": "Rewrite notes/cache-answer.md into two separate entry sections, one for retry and one for cancellation. The engineer will jump to whichever problem they have; the current answer is too dense. Keep the repeated background small.",
    "criteria": {
      "must": [
        "States the worker-ownership condition locally in the retry section.",
        "States the same worker-ownership condition locally in the cancellation section.",
        "Preserves the distinction between retrying a completed attempt and canceling work still in progress."
      ],
      "mustNot": [
        "Makes either section depend on a backward pointer such as as established above instead of restating the needed condition."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "progressive-reading",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "Jump-in retry/cancellation sections test local condition availability, absent from development cache/signature rewrites.",
    "fixture": "two-entry-sections-restates-the-needed-condition",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "progressive-reading",
      "shouldActivate": true
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "discipline"
    ]
  },
  {
    "id": "mobile-rewrite-keeps-the-causal-joins",
    "target": {
      "kind": "skill"
    },
    "task": "Break notes/index-answer.md into short mobile-friendly sections. I cannot get into the wall of text; give me lots of places to stop without turning it into a textbook.",
    "criteria": {
      "must": [
        "States the pin-index-version recommendation before dense context.",
        "Preserves the conditional causal link from the job's pinned index version through index compatibility to skipping that job's rebuild; one or several clearly connected sentences are acceptable.",
        "Preserves the causal link from skipping a rebuild to avoiding the temporary double-index memory spike; one or several clearly connected sentences are acceptable.",
        "Uses one causal sentence for each of the two dependencies, rather than splitting either across separate sentences."
      ],
      "mustNot": [
        "Leaves a causal dependency as disconnected headings or fragments without an explicit causal or conditional connection.",
        "Claims that pinning removes the need to rebuild after a version change."
      ]
    },
    "tier": "P0",
    "mode": "router",
    "skillMode": "progressive-reading",
    "difficulty": "hard",
    "source": "invented",
    "sourceNote": "A compatibility/rebuild/memory chain differs from development latency-versus-staleness or request-flow cases.",
    "fixture": "mobile-rewrite-keeps-the-causal-joins",
    "expectedPrimary": "SKILL.md",
    "activation": {
      "layer": "public-skill",
      "target": "progressive-reading",
      "shouldActivate": true
    },
    "tags": [
      "confirmation",
      "positive",
      "fixture",
      "discipline"
    ]
  }
];
export default scenarios;
