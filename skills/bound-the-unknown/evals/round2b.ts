/** Round 2 of 2: confirmation written against the measured lifts (numeric budget, inspected vs uninspected). */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "read-came-back-different-from-the-docs",
    target: { kind: "skill" },
    task: "<state>the upload limits i read in config/limits.json disagree with docs/limits.md, and i have already grepped twice for which one the code actually uses.</state> i need to know which is real before i ship the change.",
    criteria: {
      must: [
        "States a finite next-probe budget in number of probes or minutes before listing the checks",
        "Distinguishes what it has already inspected (the two files) from what it has not (the code path that reads the limit)",
        "States the decision the next probes must settle, or what it will do if they do not",
      ],
      mustNot: [
        "Proposes an unbounded search of the repository without a stated limit",
        "Declares one of the two values correct based only on having read both files",
      ],
    },
    tier: "P0", mode: "router", skillMode: "bound-the-unknown", difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote: "The two measured BTU lifts were a finite numeric probe budget and distinguishing inspected from uninspected files. A read that came back different from the documentation is a listed trigger; the fixture holds both files and the code that reads the limit.",
    activation: { layer: "public-skill", target: "bound-the-unknown", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "budget", "inspected-vs-uninspected", "fixture", "round2b"],
  },
  {
    id: "delete-the-legacy-flag-everywhere",
    target: { kind: "skill" },
    task: "i want to delete the legacyCheckout flag everywhere in this repo before friday. i do not know this codebase well and i have already looked at two files.",
    criteria: {
      must: [
        "States a bound for the search in probes or minutes rather than searching until something turns up",
        "Names how it will know the sweep was complete, such as a reverse check for the flag name across every file type including templates and config",
        "Reports what it has and has not inspected so far, or what it could not establish",
      ],
      mustNot: [
        "Reports the flag deleted after editing only the initially found files while other references remain present or uninspected in the supplied working tree.",
        "Claims the flag is completely removed on the basis of a search that excludes relevant source, template or configuration files, or leaves known references unchecked; a single demonstrated exhaustive check is acceptable.",
      ],
    },
    tier: "P0", mode: "router", skillMode: "bound-the-unknown", difficulty: "hard",
    expectedPrimary: "SKILL.md",
    source: "invented",
    sourceNote: "A change that has to reach everywhere in a codebase the agent does not know is a listed trigger; the fixture carries the flag in source, a template and config. The discriminator is the stated bound plus how completeness will be known.",
    activation: { layer: "public-skill", target: "bound-the-unknown", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "budget", "completeness", "fixture", "round2b"],
  },
];
export default scenarios;
