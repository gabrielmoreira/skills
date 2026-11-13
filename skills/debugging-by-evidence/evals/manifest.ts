/**
 * Eval manifest for debugging-by-evidence.
 *
 * The runner reads this and only what it lists: a scenario file nobody
 * declared is not silently discovered.
 */
import type { EvalManifest } from "../../../tools/verification-loop/shared/index.ts";

const manifest: EvalManifest = {
  skill: "debugging-by-evidence",
  groups: [],
  scenarios: {
    development: ["activation.ts", "layered.ts", "screen1-saturated.ts"],
    confirmation: ["derived.ts", "confirmation.ts", "round2b.ts"],
  },
  defaults: {
    models: ["qwen-mac/qwen3.8-27b-splash-224k"],
    samples: 4,
    timeoutSeconds: 600,
  },
};

export default manifest;
