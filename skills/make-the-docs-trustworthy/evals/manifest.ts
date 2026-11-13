/**
 * Eval manifest for make-the-docs-trustworthy.
 *
 * The runner reads this and only what it lists: a scenario file nobody
 * declared is not silently discovered.
 */
import type { EvalManifest } from "../../../tools/verification-loop/shared/index.ts";

const manifest: EvalManifest = {
  skill: "make-the-docs-trustworthy",
  groups: [],
  scenarios: {
    development: ["activation.ts", "screen3-saturated.ts", "derived.ts", "screen4-saturated.ts"],
    confirmation: ["confirmation.ts", "round4.ts", "round2.ts"],
  },
  defaults: {
    models: ["qwen-mac/qwen3.8-27b-splash-224k"],
    samples: 4,
    timeoutSeconds: 600,
  },
};

export default manifest;
