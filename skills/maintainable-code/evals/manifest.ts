/**
 * Eval manifest for maintainable-code.
 *
 * The runner reads this and only what it lists: a scenario file nobody
 * declared is not silently discovered.
 */
import type { EvalManifest } from "../../../tools/verification-loop/shared/index.ts";

const manifest: EvalManifest = {
  skill: "maintainable-code",
  groups: [],
  scenarios: {
    development: ["activation.ts", "maintainable-code.ts", "screen2-saturated.ts", "derived.ts"],
    confirmation: ["confirmation.ts", "round3.ts"],
  },
  defaults: {
    models: ["qwen-mac/qwen3.8-27b-splash-224k"],
    samples: 4,
    timeoutSeconds: 600,
  },
};

export default manifest;
