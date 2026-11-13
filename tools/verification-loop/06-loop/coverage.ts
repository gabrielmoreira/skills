/**
 * Which scenarios show the skill's effect.
 *
 * Spec: 06-loop/PSEUDO.md ("Coverage"). Reads the samples of one paired
 * no-skill vs with-skill run. A sample passes only when it concluded and every
 * criterion was decided met; an undecided sample counts as not passed and is
 * listed, because a gap in judgement is not evidence the skill worked.
 */
import type { Sample, Scenario } from "../shared/index.ts";

export const LABELS = ["discriminating", "saturated", "broken", "inverted", "noisy"] as const;
export type Label = (typeof LABELS)[number];
type ArmTally = { passed: number; of: number };
export type ScenarioCoverage = {
  label: Label;
  baseline: ArmTally;
  candidate: ArmTally;
  undecided: string[];
};
export type SkillCoverage = {
  counts: Record<Label, number>;
  scenarios: Record<string, ScenarioCoverage>;
  /** Rules and `section:` tags no discriminating scenario reaches. */
  uncovered: string[];
};

const passed = (sample: Sample): boolean =>
  sample.status === "concluded" &&
  sample.quality !== null &&
  sample.quality.unknown.length === 0 &&
  sample.quality.decided > 0 &&
  sample.quality.met === sample.quality.decided;

const undecided = (sample: Sample): boolean =>
  sample.status !== "concluded" ||
  sample.quality === null ||
  sample.quality.decided === 0 ||
  sample.quality.unknown.length > 0;

/** Label one scenario from its own samples; infrastructure interruptions are excluded. */
export function classifyScenario(samples: Sample[]): ScenarioCoverage {
  const eligible = samples.filter((sample) => !sample.infrastructure);
  const tally = (arm: Sample["arm"]): ArmTally => {
    const own = eligible.filter((sample) => sample.arm === arm);
    return { passed: own.filter(passed).length, of: own.length };
  };
  const baseline = tally("baseline");
  const candidate = tally("candidate");
  return {
    label: labelOf(
      baseline,
      candidate,
      eligible.some((sample) => !undecided(sample)),
    ),
    baseline,
    candidate,
    undecided: eligible.filter(undecided).map((sample) => sample.id),
  };
}

function labelOf(baseline: ArmTally, candidate: ArmTally, anyDecided: boolean): Label {
  if (baseline.of === 0 || candidate.of === 0 || !anyDecided) return "noisy";
  if (baseline.passed === baseline.of && candidate.passed === candidate.of) return "saturated";
  if (baseline.passed === 0 && candidate.passed === 0) return "broken";
  const baselineFailed = baseline.of - baseline.passed;
  // A candidate that passes no more often than the baseline shows no effect,
  // even when the one-miss allowance would otherwise admit it.
  if (
    baselineFailed * 2 >= baseline.of &&
    candidate.passed >= candidate.of - 1 &&
    candidate.passed / candidate.of > baseline.passed / baseline.of
  )
    return "discriminating";
  if (candidate.passed / candidate.of < baseline.passed / baseline.of) return "inverted";
  return "noisy";
}

const skillOf = (scenario: Scenario, sample: Sample | undefined): string =>
  scenario.target.skill ?? sample?.target.replace(/^(skill|rule):/, "").split("/")[0] ?? "unknown";

/** What a scenario claims to exercise: its rule target and its `rule:`/`section:` tags. */
function unitsOf(scenario: Scenario, skill: string): string[] {
  const units: string[] = [];
  if (scenario.target.kind === "rule") units.push(scenario.target.path);
  for (const tag of scenario.tags ?? []) {
    if (tag.startsWith("rule:")) units.push(tag.slice("rule:".length).replace(`${skill}/`, ""));
    else if (tag.startsWith("section:")) units.push(tag);
  }
  return units;
}

/** Per skill: label counts, per-scenario detail, and units without a discriminating scenario. */
export function coverageOf(
  samples: Sample[],
  scenarios: Scenario[],
  rules: Record<string, string[]>,
): { skills: Record<string, SkillCoverage> } {
  const skills: Record<string, SkillCoverage> = {};
  const units: Record<string, Set<string>> = {};
  const covered: Record<string, Set<string>> = {};
  for (const [skill, files] of Object.entries(rules)) units[skill] = new Set(files);
  for (const scenario of scenarios) {
    const own = samples.filter((sample) => sample.scenario === scenario.id);
    if (own.length === 0) continue;
    const skill = skillOf(scenario, own[0]);
    const coverage = classifyScenario(own);
    const entry = (skills[skill] ??= {
      counts: Object.fromEntries(LABELS.map((label) => [label, 0])) as Record<Label, number>,
      scenarios: {},
      uncovered: [],
    });
    entry.counts[coverage.label] += 1;
    entry.scenarios[scenario.id] = coverage;
    for (const unit of unitsOf(scenario, skill)) {
      (units[skill] ??= new Set()).add(unit);
      if (coverage.label === "discriminating") (covered[skill] ??= new Set()).add(unit);
    }
  }
  for (const [skill, entry] of Object.entries(skills)) {
    entry.uncovered = [...(units[skill] ?? [])].filter((unit) => !covered[skill]?.has(unit)).sort();
  }
  return { skills };
}
