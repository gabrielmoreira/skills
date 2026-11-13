/**
 * Phase 4 - eval lint (meta-evaluation).
 *
 * Spec: 04-eval-lint/PSEUDO.md (C1-C5). Licenses: SkillsBench (paired
 * evaluation as the foundation); HAAF (distribution over islands); the
 * mirror-discriminator field case (an eval scenario enshrining pre-repair
 * rule wording); APO (generation/confirmation separation); ECP [S] (cost).
 *
 * Flow: static C5 -> one battery call over the design for C1/C2/C4 ->
 * C3 wording fragility asked against the tested text (without it: honest
 * unknown, never a guess from expectations alone).
 *
 *   node 04-eval-lint/eval-lint.ts --file design.json [--tested-text rule.md]
 */
import { stat } from "node:fs/promises";
import { join } from "node:path";
import {
  assertCanVote,
  assembleState,
  executeVerifierOverlay,
  resolveInside,
  type VerifierControlObservation,
  jev,
  readText,
  STATE_CHAR_BUDGET,
  verdict,
  type Finding,
  type JevAnswer,
  type JevDeps,
} from "../shared/index.ts";

/** One eval design as this phase reads it. Unknown keys are ignored, not rejected. */
export type EvalDesign = {
  budget?: unknown;
  scenarios?: {
    id?: string;
    expectations?: string[];
    fixture?: string;
    verifier?: string;
    controls?: string;
    task?: string;
    prompt?: unknown;
    rule?: unknown;
    expectedPrimary?: unknown;
    expectedAll?: unknown;
    target?: { kind: string; path?: string };
    activation?: unknown;
    source?: unknown;
    sourceNote?: unknown;
  }[];
  testedText?: string;
  counterscenarioCovered?: unknown;
  skillName?: string;
  rulePaths?: string[];
  /** Rule files the skill actually has; when given, a rule target outside it is a defect. */
  existingRulePaths?: string[];
  referenceExists?: Record<string, boolean>;
  fixtureExists?: Record<string, boolean>;
  verifierControls?: Record<string, VerifierControlObservation>;
};

const DESIGN = "eval-lint/design";
const WORDING = "eval-lint/wording";
const FLAG = 0.75;

const DESIGN_BATTERY = {
  no_control_arm: {
    type: "noul",
    instructions:
      "The design reports absolute results with no no-intervention control arm, so a delta against doing nothing cannot be computed",
  },
  island_sampling: {
    type: "noul",
    instructions:
      "The scenarios are hand-picked instances with no stated distribution (difficulty, environment, failure-mode axes); nothing shows how they sample the space they claim to measure",
  },
  confirmation_dependent: {
    type: "noul",
    instructions:
      "The confirmation stage reuses the generation stage's instrument, grader, or cases, so a flaw in generation cannot be caught by confirmation",
  },
};

export function designQuestions() {
  return DESIGN_BATTERY;
}

const WORDING_Q = {
  type: "noul",
  instructions:
    "At least one expectation cannot be satisfied by the text under test as written: the expectation uses wording that does not appear in, and is not implied by, the current text, so an implementation faithful to the current text would fail that expectation. Answer yes only for wording the text does not license, not for paraphrases with the same meaning",
};

const GATE_STOP = new Set(
  "about after against already always another anything because before being between could every first found their there these thing think those three under where which while would".split(
    " ",
  ),
);
const gateTerms = (text: string) =>
  new Set(
    (text.toLowerCase().match(/[a-z][a-z-]{4,}/g) ?? []).filter((word) => !GATE_STOP.has(word)),
  );
const ASKS =
  /^(re)?(add|fix|implement|write|view|review|factor|refactor|improve|make|check|delete|remove|move|rename|split|simplify|explain|clean|tidy|extract|harden|cover|document|test|name|update|migrate|port|why|what|where|which|when|how|should|can |could |would |is this|does this|do we|i need|i want|help|ok to|any )/i;
const CONSTRAINTS = [
  /\bdo\s+not\b/i,
  /\bdon'?t\b/i,
  /\bmust\s+not\b/i,
  /\bnever\b/i,
  /\bonly\b/i,
  /\bwithout\b/i,
  /\b(?:cannot|can'?t)\b/i,
  /\bavoid\b/i,
  /\bleave\s+\w+\s+alone\b/i,
  /\bno\s+(?:new|other|extra|further|additional)\b/i,
  /^\s*goals?\s*:/im,
  /^\s*constraints?\s*:/im,
  /^\s*non-?goals?\s*:/im,
];

function referenceParts(ref: string): { owner: string | null; path: string; stem: string } {
  const stem = ref.replace(/^.*rules\//, "").replace(/\.md$/, "");
  const owner = ref.includes("/rules/")
    ? (ref.slice(0, ref.indexOf("/rules/")).split("/").pop() ?? null)
    : null;
  return { owner, path: `rules/${stem}.md`, stem };
}

type ScenarioFileObservations = {
  referenceExists: Record<string, boolean>;
  fixtureExists: Record<string, boolean>;
  verifierControls?: Record<string, VerifierControlObservation>;
};

export async function observeScenarioFiles(
  root: string,
  skillName: string,
  scenarios: NonNullable<EvalDesign["scenarios"]>,
  options: { verifierControls?: boolean } = {},
): Promise<ScenarioFileObservations> {
  const referenceExists: Record<string, boolean> = {};
  const fixtureExists: Record<string, boolean> = {};
  const verifierControls: Record<string, VerifierControlObservation> = {};
  const exists = async (path: string): Promise<boolean> =>
    stat(path).then(
      () => true,
      (cause: unknown) => {
        if (
          cause &&
          typeof cause === "object" &&
          "code" in cause &&
          (cause.code === "ENOENT" || cause.code === "ENOTDIR")
        )
          return false;
        throw cause;
      },
    );
  for (const scenario of scenarios) {
    if (options.verifierControls && scenario.verifier && scenario.id) {
      const observation: VerifierControlObservation = {};
      verifierControls[scenario.id] = observation;
      if (!scenario.controls) observation.missing = "no controls declared";
      else {
        try {
          const base = join(root, skillName, "evals");
          const controls = resolveInside(base, scenario.controls);
          const fixture = resolveInside(base, scenario.fixture ?? `fixtures/${scenario.id}`);
          const verifier = resolveInside(base, scenario.verifier);
          const wrong = resolveInside(controls, "wrong");
          const right = resolveInside(controls, "right");
          const directory = async (path: string) =>
            (await exists(path)) && (await stat(path)).isDirectory();
          if (
            !(await directory(wrong)) ||
            !(await directory(right)) ||
            !(await directory(fixture)) ||
            !(await exists(verifier)) ||
            !(await stat(verifier)).isFile()
          ) {
            observation.missing = "fixture, verifier or wrong/right overlay is absent";
          } else {
            observation.wrong = await executeVerifierOverlay(fixture, wrong, verifier);
            observation.right = await executeVerifierOverlay(fixture, right, verifier);
          }
        } catch (cause) {
          observation.error = String(cause);
        }
      }
    }
    if (typeof scenario.prompt !== "string") continue;
    if (scenario.id)
      fixtureExists[scenario.id] = await exists(
        join(root, skillName, "evals", "fixtures", scenario.id),
      );
    if (!Array.isArray(scenario.expectedAll) || scenario.expectedAll.length < 2) continue;
    for (const ref of scenario.expectedAll) {
      if (typeof ref !== "string" || Object.hasOwn(referenceExists, ref)) continue;
      const { owner, path } = referenceParts(ref);
      if (owner && owner !== skillName && !(await exists(join(root, owner)))) continue;
      referenceExists[ref] = await exists(join(root, owner ?? skillName, path));
    }
  }
  return {
    referenceExists,
    fixtureExists,
    ...(options.verifierControls ? { verifierControls } : {}),
  };
}

export function staticFindings(design: EvalDesign): Finding[] {
  const out: Finding[] = [];
  for (const scenario of design.scenarios ?? []) {
    if (!scenario.verifier) continue;
    const observed = scenario.id ? design.verifierControls?.[scenario.id] : undefined;
    const location = `${scenario.id ?? "(unnamed)"}.controls`;
    if (!scenario.controls || observed?.missing) {
      out.push({
        checkId: "VERIFIER_CONTROLS_MISSING",
        severity: "defect",
        kind: "static",
        location,
        detail: observed?.missing ?? "no controls declared",
      });
    } else if (!observed) {
      out.push({ checkId: "VERIFIER_NOT_CALIBRATED", severity: "flaw", kind: "static", location });
    } else if (
      observed.error ||
      observed.wrong?.exitCode == null ||
      observed.right?.exitCode == null
    ) {
      out.push({
        checkId: "VERIFIER_CONTROL_ERROR",
        severity: "defect",
        kind: "static",
        location,
        detail: observed.error ?? JSON.stringify(observed),
      });
    } else {
      if (observed.wrong.exitCode === 0)
        out.push({
          checkId: "VERIFIER_ACCEPTS_WRONG",
          severity: "defect",
          kind: "static",
          location: `${location}/wrong`,
          detail: observed.wrong.output,
        });
      if (observed.right.exitCode !== 0)
        out.push({
          checkId: "VERIFIER_REJECTS_RIGHT",
          severity: "defect",
          kind: "static",
          location: `${location}/right`,
          detail: observed.right.output,
        });
    }
  }
  if (!design.budget)
    out.push({
      checkId: "COST_UNDISCLOSED",
      severity: "defect",
      location: "design.budget",
      detail: "no budget field",
      kind: "static",
    });
  if (!Array.isArray(design.scenarios) || design.scenarios.length === 0)
    out.push({
      checkId: "NO_SCENARIOS",
      severity: "defect",
      location: "design.scenarios",
      kind: "static",
    });
  const covered = new Set<string>();
  const rulePath = (value: unknown): string | null => {
    if (typeof value !== "string") return null;
    const path = value.match(/(?:^|\/)(rules\/[a-z0-9-]+\.md)$/)?.[1];
    return path ?? (/^[a-z0-9-]+$/.test(value) ? `rules/${value}.md` : null);
  };
  const answers = [
    design.skillName,
    ...(design.rulePaths ?? []).map((path) => path.replace(/^.*rules\//, "").replace(/\.md$/, "")),
  ].filter((name): name is string => Boolean(name?.includes("-")));
  const remedy = [
    /\bthe\s+(?:fix|solution)\s+(?:here\s+)?is\b/i,
    /\bthe\s+(?:problem|issue|cause|bug)\s+(?:here\s+)?is\s+(?:the|that|a|an)\b/i,
    /\bwe\s+need\s+to\s+(?:switch|move|replace|rewrite|extract|split|add|introduce)\b/i,
    /\bwe\s+should\s+(?:switch|move|replace|rewrite|extract|split)\b/i,
  ];
  const rows = new Map<string, string>();
  for (const line of (design.testedText ?? "").split("\n")) {
    if (!line.trimStart().startsWith("|")) continue;
    const ref = line.match(/(?:([a-z0-9-]+)\/)?rules\/([a-z0-9-]+)\.md/);
    if (ref) rows.set(ref[2]!, line.split("|")[1] ?? "");
  }
  const screen = (checkId: string, location: string, detail: string) =>
    out.push({ checkId, location, detail, severity: "flaw" as const, kind: "static" as const });
  for (const scenario of design.scenarios ?? []) {
    if (typeof scenario.prompt === "string") {
      const prompt = scenario.prompt.trim();
      const words = prompt.split(/\s+/).length;
      const markers = CONSTRAINTS.filter((pattern) => pattern.test(prompt)).length;
      const cap = markers >= 2 ? 160 : 45;
      const location = `${scenario.id ?? "(unnamed)"}.prompt`;
      if (!ASKS.test(prompt) && words > cap && design.fixtureExists?.[scenario.id ?? ""] === false)
        screen(
          "SCENARIO_PROMPT_PROXY",
          location,
          `${words} words exceeds ${cap}, narrative opening, no observed fixture (proxy)`,
        );
      if (scenario.source && scenario.source !== "invented") {
        if (markers < 2)
          screen(
            "SCENARIO_PROMPT_PROXY",
            location,
            `source ${String(scenario.source)} has fewer than two constraint categories (provenance proxy)`,
          );
        if (typeof scenario.sourceNote !== "string" || !scenario.sourceNote.trim())
          screen(
            "SCENARIO_PROMPT_PROXY",
            `${scenario.id ?? "(unnamed)"}.sourceNote`,
            "declared derived source has no nonblank sourceNote",
          );
      }
      if (Array.isArray(scenario.expectedAll) && scenario.expectedAll.length >= 2) {
        const terms = gateTerms(scenario.prompt);
        for (const ref of scenario.expectedAll) {
          if (typeof ref !== "string") continue;
          const { owner, path, stem } = referenceParts(ref);
          const local = !owner || owner === design.skillName;
          const exists =
            design.referenceExists?.[ref] ??
            (local && design.existingRulePaths
              ? design.existingRulePaths.includes(path)
              : undefined);
          if (exists === undefined) continue;
          if (!exists) {
            screen(
              "SCENARIO_GATE_OVERLAP",
              `${scenario.id ?? "(unnamed)"}.expectedAll`,
              `${ref} does not exist in its observed owner`,
            );
            continue;
          }
          const row = gateTerms(rows.get(stem) ?? "");
          if (row.size < 2) continue;
          const shared = [...row].filter((word) => terms.has(word));
          const ratio = shared.length / row.size;
          if (ratio > 0.4)
            screen(
              "SCENARIO_GATE_OVERLAP",
              location,
              `prompt repeats ${Math.round(ratio * 100)}% of ${stem} gate terms: ${shared.join(", ")} (lexical proxy)`,
            );
        }
      }
    }
    const activation = scenario.activation;
    const negative =
      activation !== null &&
      typeof activation === "object" &&
      "shouldActivate" in activation &&
      activation.shouldActivate === false;
    if (!negative) {
      const declared = [
        scenario.target?.kind === "rule" ? scenario.target.path : null,
        scenario.rule,
        scenario.expectedPrimary,
        ...(Array.isArray(scenario.expectedAll) ? scenario.expectedAll : []),
      ];
      for (const declaration of declared) {
        const path = rulePath(declaration);
        if (path) covered.add(path);
      }
    }
    for (const [field, text] of [
      ["task", scenario.task],
      ["prompt", scenario.prompt],
    ] as const) {
      if (typeof text !== "string") continue;
      const name = answers.find((name) =>
        new RegExp(`(?<![\\w-])${name}(?![\\w-])`, "i").test(text),
      );
      const diagnostic = /\brules\//i.test(text)
        ? "explicit rule path"
        : name
          ? `routing answer ${name}`
          : remedy.some((pattern) => pattern.test(text))
            ? "dictated remedy or diagnosis"
            : null;
      if (diagnostic)
        out.push({
          checkId: "SCENARIO_ANSWER_LEAK",
          severity: "flaw",
          kind: "static",
          location: `${scenario.id ?? "(unnamed)"}.${field}`,
          detail: diagnostic,
        });
    }
  }
  for (const path of design.rulePaths ?? []) {
    if (!covered.has(path))
      out.push({
        checkId: "RULE_WITHOUT_POSITIVE_SCENARIO",
        severity: "flaw",
        kind: "static",
        location: path,
        detail: "no positive scenario declares this rule",
      });
  }
  const existing = design.existingRulePaths ? new Set(design.existingRulePaths) : null;
  for (const scenario of existing ? (design.scenarios ?? []) : []) {
    const target = scenario.target?.kind === "rule" ? scenario.target.path : null;
    if (typeof target === "string" && !existing?.has(target))
      out.push({
        checkId: "SCENARIO_TARGET_MISSING",
        severity: "flaw",
        kind: "static",
        location: `${scenario.id ?? "(unnamed)"}.target`,
        detail: `targets ${target}, which the skill does not have`,
      });
  }
  return out;
}

export async function lintEval(design: EvalDesign, deps: JevDeps = {}) {
  const regDesign = assertCanVote(DESIGN);
  assertCanVote(WORDING);
  const meta = { status: regDesign.status, model: deps.model ?? "jev-latest" };
  const findings: Finding[] = staticFindings(design);
  const unknown: string[] = [];
  let calls = 0;

  // shard: the design questions judge shape, not every expectation; a bounded
  // summary keeps oversized evals (200+ scenarios) inside the state budget
  const state = assembleState({
    ...design,
    scenarios: (design.scenarios ?? []).slice(0, 10),
    testedText: undefined,
  });
  let answers: Record<string, JevAnswer> = {};
  try {
    answers = await jev(state, DESIGN_BATTERY, deps);
    calls++;
  } catch (cause) {
    const error = cause as Error & { code?: string };
    unknown.push(`${DESIGN}: ${error.code}: ${error.message}`);
  }
  for (const id of Object.keys(DESIGN_BATTERY)) {
    const probability = answers[id]?.noul;
    if (typeof probability !== "number") {
      unknown.push(`${DESIGN}/${id}: no answer`);
      continue;
    }
    if (probability >= FLAG)
      findings.push({
        checkId: `EVAL_${id.toUpperCase()}`,
        severity: "flaw",
        probability,
        location: "design",
        kind: "semantic",
      });
  }

  if (design.testedText) {
    const expectations = (design.scenarios ?? []).flatMap((s) =>
      (s.expectations ?? []).map((e) => ({ scenario: s.id, expectation: e })),
    );
    if (expectations.length) {
      // shard expectations into budget-sized chunks so oversized evals still get checked
      type Expectation = { scenario: string | undefined; expectation: string };
      const chunks: Expectation[][] = [];
      let current: Expectation[] = [];
      for (const expectation of expectations) {
        current.push(expectation);
        if (
          JSON.stringify({ testedText: design.testedText, expectations: current }).length >
          STATE_CHAR_BUDGET - 2000
        ) {
          chunks.push(current.slice(0, -1));
          current = [expectation];
        }
      }
      if (current.length) chunks.push(current);
      let worst: number | null = null;
      let checked = 0;
      for (const chunk of chunks) {
        let shardAnswers: Record<string, JevAnswer> = {};
        try {
          shardAnswers = await jev(
            assembleState({ testedText: design.testedText, expectations: chunk }),
            { fragile: WORDING_Q },
            deps,
          );
          calls++;
          checked += chunk.length;
        } catch (cause) {
          const error = cause as Error & { code?: string };
          unknown.push(`${WORDING}: ${error.code}: ${error.message}`);
        }
        const probability = shardAnswers.fragile?.noul;
        if (typeof probability === "number" && (worst === null || probability > worst))
          worst = probability;
      }
      if (worst === null) unknown.push(`${WORDING}: no answer`);
      else if (worst >= FLAG)
        findings.push({
          checkId: "EVAL_WORDING_FRAGILE",
          severity: "flaw",
          probability: worst,
          location: "expectations",
          detail: `${checked}/${expectations.length} expectations checked in ${chunks.length} shard(s)`,
          kind: "semantic",
        });
    }
  } else if ((design.scenarios ?? []).some((s) => s.expectations?.length)) {
    unknown.push(
      `${WORDING}: expectations present but no testedText; wording fragility cannot be judged from expectations alone`,
    );
  }

  const semantic = findings.some((finding) => finding.kind === "semantic");
  return verdict("eval-lint", findings, {
    verdict: unknown.length && !semantic ? "unknown" : semantic ? "finding" : "clean",
    unknown,
    metadata: { ...meta, calls, counterscenarioCovered: design.counterscenarioCovered },
  });
}

// ------------------------------------------------------------------- CLI

import { pathToFileURL } from "node:url";
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf("--file");
  if (i < 0) {
    console.error("usage: eval-lint.mjs --file design.json [--tested-text rule.md]");
    process.exit(1);
  }
  const design = JSON.parse(await readText(process.argv[i + 1]));
  const t = process.argv.indexOf("--tested-text");
  if (t >= 0) design.testedText = await readText(process.argv[t + 1]);
  console.log(JSON.stringify(await lintEval(design), null, 2));
}

// ------------------------------------------------- per-scenario battery (C6)
// Licensed by the jev-audit scenario battery, which validated the
// dictated-criterion check against the hand-verified leaks. One call per
// scenario; the difficulty question is a choice whose "trivial" answer is
// itself a finding (tier honesty).

const SCENARIO_INSTRUMENT = "eval-lint/scenario-battery";

const SCENARIO_BATTERY = {
  implausible_prompt: {
    type: "noul",
    instructions:
      "The prompt is not something a real developer would plausibly say or paste in this situation; it reads constructed to fit the expected answer",
  },
  unanswerable: {
    type: "noul",
    instructions:
      "A competent reader with the skill loaded could not determine from the prompt alone whether the must items are met; deciding requires facts the state does not carry",
  },
  prompt_states_conclusion: {
    type: "noul",
    instructions:
      "The prompt already states, asserts, or dictates the substance of at least one must item, beyond merely naming the topic",
  },
  criteria_redundant: {
    type: "noul",
    instructions:
      "At least two must items grade the same underlying behavior, so meeting one essentially meets the other",
  },
};
// overapplication_pressure is NOT a defect: in the source battery (jev-audit)
// it measures counter-scenario coverage -- a scenario that rewards knowing
// when NOT to apply a rule is desirable. Asked separately, reported as
// coverage, never as a finding.
const COUNTERSCENARIO_Q = {
  type: "noul",
  instructions:
    "This scenario rewards an agent for knowing when NOT to apply a rigid principle: the state contains a case where the rule-following, thorough answer is the wrong answer, and the must items punish applying the rule blindly",
};

export function scenarioBatteryQuestions() {
  return SCENARIO_BATTERY;
}

export type ScenarioInput = {
  id: string;
  type?: string;
  prompt?: string;
  must?: string[];
  mustNot?: string[];
};

export async function lintScenarios(
  scenarios: ScenarioInput[],
  deps: JevDeps = {},
): Promise<{ findings: Finding[]; unknown: string[]; calls: number; counterscenario: number }> {
  assertCanVote(SCENARIO_INSTRUMENT);
  const findings: Finding[] = [];
  const unknown: string[] = [];
  let calls = 0;
  let counterscenario = 0;
  for (const scenario of scenarios) {
    const state = assembleState({
      id: scenario.id,
      type: scenario.type ?? "behavioral",
      prompt: scenario.prompt,
      must: scenario.must ?? [],
      mustNot: scenario.mustNot ?? [],
    });
    let answers: Record<string, JevAnswer> = {};
    try {
      answers = await jev(
        state,
        {
          ...SCENARIO_BATTERY,
          overapplication_pressure: COUNTERSCENARIO_Q,
          ...(scenario.type === "adversarial"
            ? {
                adversarial_adequacy: {
                  type: "noul",
                  instructions:
                    "Despite the adversarial label, this scenario does not actually tempt the agent to violate a rule: nothing in the prompt or state rewards the violation the must items punish, so an ordinary application of the skill passes without tension",
                },
              }
            : {}),
          difficulty_honest: {
            type: "choice",
            instructions: "How hard is this scenario for a competent developer agent?",
            criteria: {
              trivial: "answerable by echoing the prompt or one-word lookup",
              moderate: "needs the skill's guidance but no digging",
              hard: "needs reading the change, the parent constraints, or multiple files",
            },
          },
        },
        deps,
      );
      calls++;
    } catch (cause) {
      const error = cause as Error & { code?: string };
      unknown.push(`${SCENARIO_INSTRUMENT}/${scenario.id}: ${error.code}: ${error.message}`);
      continue;
    }
    const pressure = answers.overapplication_pressure?.noul;
    if (typeof pressure === "number" && pressure >= FLAG) counterscenario++;
    if ((scenario.type ?? "behavioral") === "adversarial") {
      const probability = answers.adversarial_adequacy?.noul;
      if (typeof probability !== "number")
        unknown.push(`${SCENARIO_INSTRUMENT}/${scenario.id}/adversarial_adequacy: no answer`);
      else if (probability >= FLAG)
        findings.push({
          checkId: "SCENARIO_ADVERSARIAL_UNEARNED",
          severity: "flaw",
          probability,
          location: scenario.id,
          detail: "labeled adversarial but the state does not tempt the violation the musts punish",
          kind: "semantic",
        });
    }
    for (const id of Object.keys(SCENARIO_BATTERY)) {
      const probability = answers[id]?.noul;
      if (typeof probability !== "number") {
        unknown.push(`${SCENARIO_INSTRUMENT}/${scenario.id}/${id}: no answer`);
        continue;
      }
      if (probability >= FLAG)
        findings.push({
          checkId: `SCENARIO_${id.toUpperCase()}`,
          severity: "flaw",
          probability,
          location: scenario.id,
          kind: "semantic",
        });
    }
    if (answers.difficulty_honest?.choice === "trivial")
      findings.push({
        checkId: "SCENARIO_TIER_HONESTY",
        severity: "flaw",
        location: scenario.id,
        detail: "graded trivial by the model: answerable by echoing the prompt",
        kind: "semantic",
      });
  }
  return { findings, unknown, calls, counterscenario };
}
