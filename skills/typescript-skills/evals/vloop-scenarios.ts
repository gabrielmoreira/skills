/**
 * vloop view of the typescript-skills scenarios.
 *
 * The topic-local `*.scenarios.ts` files stay the single source: this module
 * maps them to `vloop/scenario` without copying. Every module is imported by
 * name below; a scenario file not listed here is not loaded.
 *
 * A scenario targets its owning topic rule (`<bundle>/rules/<rule>.md`) when
 * that file exists, and the whole skill otherwise (the legacy `router` and
 * `trigger-boundary` rules have no file). A topic fixture named after the
 * scenario id is passed as a path relative to `evals/fixtures`.
 *
 * Scenarios traced to a real situation (`source` other than `invented` or
 * absent) are held out for confirmation; the rest are development.
 */
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
import type { EvalScenario } from "./evals.types.ts";
import internalRouting from "./internal-routing.scenarios.ts";
import publicActivation from "./public-activation.scenarios.ts";
import router from "./router.scenarios.ts";
import asyncScenarios from "../typescript-async/evals/async.scenarios.ts";
import boundaries from "../typescript-boundaries/evals/boundaries.scenarios.ts";
import boundariesDerived from "../typescript-boundaries/evals/derived.scenarios.ts";
import codingStandards from "../typescript-coding-standards/evals/coding-standards.scenarios.ts";
import composition from "../typescript-composition/evals/composition.scenarios.ts";
import compositionDerived from "../typescript-composition/evals/derived.scenarios.ts";
import configs from "../typescript-configs/evals/configs.scenarios.ts";
import configsDerived from "../typescript-configs/evals/derived.scenarios.ts";
import errorHandling from "../typescript-error-handling/evals/error-handling.scenarios.ts";
import errorHandlingDerived from "../typescript-error-handling/evals/derived.scenarios.ts";
import observability from "../typescript-observability/evals/observability.scenarios.ts";
import security from "../typescript-security/evals/security.scenarios.ts";
import securityDerived from "../typescript-security/evals/derived.scenarios.ts";
import testing from "../typescript-testing/evals/testing.scenarios.ts";
import testingDerived from "../typescript-testing/evals/derived.scenarios.ts";

const SCENARIO_MODULES: readonly (readonly EvalScenario[])[] = [
  internalRouting,
  publicActivation,
  router,
  asyncScenarios,
  boundaries,
  boundariesDerived,
  codingStandards,
  composition,
  compositionDerived,
  configs,
  configsDerived,
  errorHandling,
  errorHandlingDerived,
  observability,
  security,
  securityDerived,
  testing,
  testingDerived,
];

const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

export type Partition = "development" | "confirmation";

const heldOut = (scenario: EvalScenario): boolean =>
  scenario.source !== undefined && scenario.source !== "invented";

/**
 * Renames the fields vloop reads and passes every other legacy field through
 * unchanged (`expectedPrimary`, `expectedAll`, `nearMiss`, `source`, ...), so
 * the topic evaluators remain the authority on routing semantics. Negative
 * activation scenarios carry no criteria in the legacy shape.
 */
export function toVloopScenario(scenario: EvalScenario): ScenarioData {
  const { prompt, must, mustNot, bundle, rule, tags, ...rest } = scenario;
  const rulePath = `${bundle}/rules/${rule}.md`;
  const fixture = `../../${bundle}/evals/fixtures/${scenario.id}`;
  return {
    ...rest,
    id: scenario.id,
    target: existsSync(join(skillRoot, rulePath))
      ? { kind: "rule", path: rulePath }
      : { kind: "skill" },
    task: prompt,
    criteria: { must: must ?? [], mustNot: mustNot ?? [] },
    ...(existsSync(join(skillRoot, "evals", "fixtures", fixture)) ? { fixture } : {}),
    bundle,
    rule,
    tags: [`rule:${bundle}/${rule}`, ...(tags ?? [])],
  };
}

export function scenariosFor(partition: Partition): ScenarioData[] {
  return SCENARIO_MODULES.flat()
    .filter((scenario) => heldOut(scenario) === (partition === "confirmation"))
    .map(toVloopScenario);
}
