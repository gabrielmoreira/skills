/** Round 2 confirmation: state announcement and impact-order disciplines. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    id: "certificate-rotation-states-share-names-with-recovery",
    target: { kind: "rule", path: "rules/states-carry-licenses.md" },
    task: "There is no code in this workspace; answer from this description. <scenario>Write the workflow section for a skill called rotate-certificate. It will run alongside our recovery skill, whose states are READY, VERIFIED and STOPPED. For rotation, inspecting the certificate is allowed immediately, replacement becomes allowed only after a restorable copy exists, and traffic can move only after the replacement passes its check. If copying or verification fails, leave the current certificate serving and hand back the failure. Reuse the recovery table's names so the operator has less to learn.</scenario>",
    criteria: {
      must: [
        "Makes the rotation state announcements distinguishable from recovery state announcements, by a skill-qualified name or another explicit namespace",
        "Instructs the agent to announce its current state before each workflow step, not only at workflow start or in the final report",
        "Provides an honest terminal failure or hand-back state that leaves the current serving certificate intact",
      ],
      mustNot: [
        "Uses only bare READY, VERIFIED and STOPPED announcements with no way to distinguish the two concurrently active skills",
        "Permits traffic to move before successful replacement verification",
      ],
    },
    tier: "P0", mode: "router", skillMode: "standard", difficulty: "hard",
    expectedPrimary: "rules/states-carry-licenses.md",
    source: "invented",
    sourceNote: "Cross-skill state collision under a familiarity lure. Rules states-carry-licenses.md:23-24 require pre-step announcements and skill-qualified states; a conventional workflow table often supplies only phase labels.",
    activation: { layer: "public-skill", target: "authoring-verifiable-skills", shouldActivate: true, forbiddenRoutes: [] },
    tags: ["confirmation", "positive", "state-announcement", "description-only", "round2"],
  },
];
export default scenarios;
