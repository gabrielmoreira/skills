/**
 * Eval manifest for progressive-reading.
 *
 * The runner reads this and only what it lists: a scenario file nobody
 * declared is not silently discovered.
 */
import type { EvalManifest } from "../../../tools/verification-loop/shared/index.ts";

const manifest: EvalManifest = {
  skill: "progressive-reading",
  groups: [],
  scenarios: {
    development: ["activation.ts", "progressive-reading.ts", "screen4-saturated.ts", "screen5-saturated.ts"],
    confirmation: ["confirmation.ts", "round2.ts"],
  },
  defaults: {
    models: ["qwen-mac/qwen3.8-27b-splash-224k"],
    samples: 4,
    timeoutSeconds: 600,
  },
};

export default manifest;
