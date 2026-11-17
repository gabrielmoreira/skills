/**
 * Phase 4 - eval lint (meta-evaluation).
 *
 * Spec: 04-eval-lint/PSEUDO.md. Licenses: SkillsBench (paired evaluation as
 * the foundation); HAAF (distribution over islands); the mirror-discriminator
 * field case (an eval scenario enshrining pre-repair rule wording); APO
 * (generation/confirmation separation); ECP [S] (cost).
 *
 * Static predicates over scenarios and manifests, zero model cost. The Jev
 * questions for C1-C4 are specified and not implemented.
 */
import { stat } from "node:fs/promises";
import { join } from "node:path";
import {
  executeVerifierOverlay,
  resolveInside,
  type VerifierControlObservation,
  type Finding,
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
  skillName?: string;
  rulePaths?: string[];
  /** Rule files the skill actually has; when given, a rule target outside it is a defect. */
  existingRulePaths?: string[];
  referenceExists?: Record<string, boolean>;
  fixtureExists?: Record<string, boolean>;
  verifierControls?: Record<string, VerifierControlObservation>;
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
