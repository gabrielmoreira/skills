/**
 * Eval manifest for keep-the-thread-across-boundaries.
 *
 * The runner reads this and only what it lists: a scenario file nobody
 * declared is not silently discovered.
 */
import type { EvalManifest } from "../../../tools/verification-loop/shared/index.ts";

const manifest: EvalManifest = {
  skill: "keep-the-thread-across-boundaries",
  groups: [],
  scenarios: {
    development: ["activation.ts", "screen3-saturated.ts", "derived.ts"],
    confirmation: ["round4.ts"],
  },
  defaults: {
    models: ["qwen-mac/qwen3.8-27b-splash-224k"],
    samples: 4,
    timeoutSeconds: 600,
  },
};

export default manifest;
