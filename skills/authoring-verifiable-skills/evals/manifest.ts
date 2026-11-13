/**
 * Eval manifest for authoring-verifiable-skills.
 *
 * The runner reads this and only what it lists: a scenario file nobody
 * declared is not silently discovered.
 */
import type { EvalManifest } from "../../../tools/verification-loop/shared/index.ts";

const manifest: EvalManifest = {
  skill: "authoring-verifiable-skills",
  groups: [],
  scenarios: {
    development: ["activation.ts", "screen1-saturated.ts", "screen2-saturated.ts"],
    confirmation: ["confirmation.ts", "round2.ts", "round3.ts"],
  },
  defaults: {
    models: ["qwen-mac/qwen3.8-27b-splash-224k"],
    samples: 4,
    timeoutSeconds: 600,
  },
};

export default manifest;
