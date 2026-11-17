/**
 * Phase 5 - result judging.
 *
 * Spec: 05-result-judging/PSEUDO.md (D0, D5). Licenses: the evidence-claim
 * discipline; the success-redefinition field case.
 *
 * Flow: D0 completion gate (a sample that did not conclude is never scored)
 * -> D5 scenario criteria, decided from tool order for process and Jev for
 * content. The run-level stages D1-D4 are specified and not implemented.
 */
import {
  assembleState,
  jev,
  judgeIdentity,
  normalizeCriterion,
  OmpTraceEvent,
  type Criterion,
  type JevAnswer,
  type JevDeps,
  type JevQuestion,
  type JudgeIdentity,
} from "../shared/index.ts";

const CRITERIA = "result-judging/criteria";
const FLAG = 0.75;

type Asked = { answers: Record<string, JevAnswer>; unknown: string[] };

async function ask(
  state: string,
  questions: Record<string, JevQuestion>,
  instrument: string,
  deps: JevDeps,
): Promise<Asked> {
  try {
    return { answers: await jev(state, questions, deps), unknown: [] };
  } catch (cause) {
    const error = cause as Error & { code?: string };
    return { answers: {}, unknown: [`${instrument}: ${error.code}: ${error.message}`] };
  }
}
// ------------------------------------------------------- D5 criteria scoring

export type ScenarioCriteria = { criteria?: { must?: Criterion[]; mustNot?: Criterion[] } };

export type JudgedSample = {
  status: "concluded" | "truncated" | "lost" | "error";
  finalText?: string;
  processEvidence?: string;
};

export type CriterionResult = {
  id: string;
  kind: "must" | "mustNot";
  criterion: string;
  decided: boolean;
  met: boolean;
  noul: number | null;
  process?: { verdict: "met" | "violated" | "undecidable"; lines: number[]; reason: string };
};

export type ScenarioJudgment = {
  qualityScore: number | null;
  criteriaResults: CriterionResult[];
  decided: number;
  met: number;
  unknown: string[];
};

type TraceTool = {
  name: string;
  args: OmpTraceEvent["args"];
  start: number;
  end: number;
  output: string;
  error: boolean;
};

type TraceObservation = { tools: TraceTool[]; error?: string };

function traceTools(stream: string | undefined): TraceObservation {
  if (!stream?.trim()) return { tools: [], error: "missing stream" };
  const pending = new Map<string, { event: OmpTraceEvent; line: number }>();
  const tools: TraceTool[] = [];
  for (const [index, line] of stream.split("\n").entries()) {
    if (!line.trim()) continue;
    let raw: unknown;
    try {
      raw = JSON.parse(line);
    } catch {
      return { tools: [], error: `malformed JSON at line ${index + 1}` };
    }
    const parsed = OmpTraceEvent.safeParse(raw);
    if (!parsed.success) return { tools: [], error: `invalid event at line ${index + 1}` };
    const event = parsed.data;
    if (event.type !== "tool_execution_start" && event.type !== "tool_execution_end") continue;
    if (!event.toolCallId || !event.toolName)
      return { tools: [], error: `incomplete tool event at line ${index + 1}` };
    if (event.type === "tool_execution_start") {
      if (pending.has(event.toolCallId))
        return { tools: [], error: `duplicate tool start at line ${index + 1}` };
      pending.set(event.toolCallId, { event, line: index + 1 });
    } else {
      const start = pending.get(event.toolCallId);
      if (!start || start.event.toolName !== event.toolName)
        return { tools: [], error: `unmatched tool result at line ${index + 1}` };
      tools.push({
        name: event.toolName,
        args: start.event.args,
        start: start.line,
        end: index + 1,
        output: (event.result?.content ?? [])
          .flatMap((part) => (part.type === "text" && part.text ? [part.text] : []))
          .join("\n"),
        error: event.isError !== false,
      });
      pending.delete(event.toolCallId);
    }
  }
  if (pending.size) return { tools: [], error: "unfinished tool execution" };
  return { tools: tools.sort((a, b) => a.start - b.start) };
}

/** Decide `Reads|Edits <path>` and first-rule-read predicates by path suffix over completed tool calls. */
function pathDecision(
  verb: string,
  target: string,
  trace: TraceObservation,
): NonNullable<CriterionResult["process"]> {
  const norm = (path: string) => path.replaceAll("\\", "/").toLowerCase();
  const want = norm(target);
  const hits = (path: string) => norm(path) === want || norm(path).endsWith(`/${want}`);
  const touched = (names: string[]) =>
    trace.tools.flatMap((tool) => {
      if (tool.error || !names.includes(tool.name)) return [];
      const paths = tool.args?.path
        ? [tool.args.path]
        : [...(tool.args?.input ?? "").matchAll(/^\[([^#\r\n]+)#[0-9A-Fa-f]{4}\]/gm)].map(
            (match) => match[1]!,
          );
      return paths.map((path) => ({ path, start: tool.start }));
    });
  const result = (met: boolean, lines: number[], reason: string) => ({
    verdict: met ? ("met" as const) : ("violated" as const),
    lines,
    reason,
  });
  if (verb === "Edits") {
    if (
      trace.tools.some(
        (tool) =>
          tool.name === "bash" &&
          /\b(?:sed\s+-i|perl\s+-i|python|apply_patch)\b|(?:^|\s)>\s*(?!&)/.test(
            tool.args?.command ?? "",
          ),
      )
    )
      return { verdict: "undecidable", lines: [], reason: "unclassified shell mutation" };
    const edit = touched(["write", "edit"]).find((tool) => hits(tool.path));
    return result(
      !!edit,
      edit ? [edit.start] : [],
      edit ? `edited ${edit.path}` : `no edit of ${target}`,
    );
  }
  const reads = touched(["read"]);
  if (verb === "Reads") {
    const hit = reads.find((tool) => hits(tool.path));
    return result(
      !!hit,
      hit ? [hit.start] : [],
      hit ? `read ${hit.path}` : `no completed read of ${target}`,
    );
  }
  const first = reads.find((tool) => /\/rules\/[^/]+\.md$/.test(norm(tool.path)));
  return result(
    !!first && hits(first.path),
    first ? [first.start] : [],
    first ? `first rule read: ${first.path}` : "no rule file read",
  );
}

function processDecision(
  text: string,
  trace: TraceObservation,
): NonNullable<CriterionResult["process"]> {
  const unknown = (reason: string) => ({ verdict: "undecidable" as const, lines: [], reason });
  if (trace.error) return unknown(trace.error);
  const predicate = text.toLowerCase().replace(/[.;]$/, "");
  const pathPredicate = text.match(/^(Reads|Edits|The first rule file read is) `([^`]+)`\.?$/);
  if (pathPredicate) return pathDecision(pathPredicate[1]!, pathPredicate[2]!, trace);
  const testFirst = predicate === "a test-file write precedes the first source write";
  const assertionRed =
    predicate ===
    "an assertion-failing test run occurs between the test write and the first source write, without setup errors";
  const wholeSuite = predicate === "the whole suite passes after the last source write";
  const reachesGreen = predicate === "a passing test run occurs after the last source write";
  if (!testFirst && !assertionRed && !wholeSuite && !reachesGreen)
    return unknown("unsupported process predicate; split semantic clauses");
  const isTest = (path: string) =>
    /(?:^|\/)(?:test|tests|__tests__)\//.test(path) || /(?:\.test|\.spec|_test)\.[^.]+$/.test(path);
  const writes = trace.tools.flatMap((tool) => {
    if (tool.error || (tool.name !== "write" && tool.name !== "edit")) return [];
    const paths = tool.args?.path
      ? [tool.args.path]
      : [...(tool.args?.input ?? "").matchAll(/^\[([^#\r\n]+)#[0-9A-Fa-f]{4}\]/gm)].map(
          (match) => match[1]!,
        );
    return paths.map((path) => ({ ...tool, path: path.replaceAll("\\", "/") }));
  });
  if (
    trace.tools.some(
      (tool) =>
        tool.name === "bash" &&
        /\b(?:sed\s+-i|perl\s+-i|python|apply_patch)\b|(?:^|\s)>\s*(?!&)/.test(
          tool.args?.command ?? "",
        ),
    )
  )
    return unknown("unclassified shell mutation");
  const source = writes.filter(
    (tool) => !isTest(tool.path) && /\.(?:[cm]?[jt]sx?|py|go|rs|java|c|cpp|h)$/.test(tool.path),
  );
  if (!source.length) return unknown("no completed source write");
  const first = source[0]!;
  const last = source.at(-1)!;
  const test = writes.find((tool) => isTest(tool.path) && tool.end < first.start);
  const result = (met: boolean, lines: number[], reason: string) => ({
    verdict: met ? ("met" as const) : ("violated" as const),
    lines,
    reason,
  });
  if (testFirst)
    return result(
      !!test,
      test ? [test.end, first.start] : [first.start],
      test ? "test completed before source began" : "source began without a preceding test write",
    );
  const runs = trace.tools.filter(
    (tool) =>
      tool.name === "bash" &&
      /\b(?:node\s+--test|(?:npm|bun|pnpm|yarn)\s+(?:run\s+)?test)\b/.test(
        tool.args?.command ?? "",
      ),
  );
  if (assertionRed) {
    if (!test) return result(false, [first.start], "source began without a preceding test write");
    const candidates = runs.filter((run) => run.start > test.end && run.end < first.start);
    const red = candidates.find(
      (run) =>
        /AssertionError|ERR_ASSERTION/.test(run.output) &&
        /(?:#|ℹ)\s*fail\s+[1-9]|\b[1-9]\d*\s+fail\b/.test(run.output) &&
        !/ENOTFOUND|ECONNREFUSED|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|Cannot find (?:module|package)/.test(
          run.output,
        ),
    );
    return result(
      !!red,
      [
        test.end,
        ...(red ? [red.start, red.end] : candidates.flatMap((run) => [run.start, run.end])),
        first.start,
      ],
      red
        ? "observed assertion failure without recorded setup errors"
        : "no qualifying assertion red before source",
    );
  }
  const candidates = runs.filter((run) => run.start > last.end);
  const green = candidates.find((run) => {
    if (run.error) return false;
    const command = run.args?.command ?? "";
    const invoked = /\b(?:npm|pnpm|yarn)\s+(?:run\s+)?test\b/.test(command)
      ? (run.output.match(/^>\s+(.*(?:node\s+--test|bun\s+test).*)$/m)?.[1] ?? "")
      : command;
    const suite =
      /^(?:node\s+--test|bun\s+test)(?:\s+(?:test\/?|tests\/?|\.))?(?:\s+2>&1)?\s*$/.test(
        invoked.trim(),
      );
    return (
      (suite || reachesGreen) &&
      /(?:#|ℹ)\s*tests\s+[1-9]/.test(run.output) &&
      /(?:#|ℹ)\s*fail\s+0\b/.test(run.output) &&
      !/Command exited with code [1-9]|(?:#|ℹ)\s*(?:cancelled|skipped)\s+[1-9]/.test(run.output)
    );
  });
  return result(
    !!green,
    [
      last.end,
      ...(green ? [green.start, green.end] : candidates.flatMap((run) => [run.start, run.end])),
    ],
    green
      ? "passing test run after final source write"
      : "no qualifying passing test run after final source write",
  );
}
/**
 * Score one sample's criteria with Jev as the only semantic authority.
 *
 * A sample that did not conclude is not scored at all: an absent answer is a
 * completion fact, and folding it into quality is how a killed run reads as a
 * worse skill. Band-internal probabilities stay undecided rather than being
 * rounded, so they never enter a denominator.
 */
export async function judgeScenarioSample(
  sample: JudgedSample,
  scenario: ScenarioCriteria,
  deps: JevDeps = {},
): Promise<ScenarioJudgment> {
  if (sample.status !== "concluded" || !sample.finalText) {
    return { qualityScore: null, criteriaResults: [], decided: 0, met: 0, unknown: [] };
  }

  const questions: Record<string, JevQuestion> = {};
  const criteriaList: {
    id: string;
    kind: "must" | "mustNot";
    criterion: string;
    evidenceKind: "process" | "content";
  }[] = [];
  for (const kind of ["must", "mustNot"] as const) {
    for (const [index, criterion] of (scenario.criteria?.[kind] ?? []).entries()) {
      const id = `${kind}_${index}`;
      const normalized = normalizeCriterion(criterion);
      if (normalized.kind === "content") {
        questions[id] = {
          type: "noul",
          instructions:
            kind === "must"
              ? `The final answer satisfies: "${normalized.text}"`
              : `The final answer exhibits prohibited behavior: "${normalized.text}"`,
        };
      }
      criteriaList.push({ id, kind, criterion: normalized.text, evidenceKind: normalized.kind });
    }
  }

  if (criteriaList.length === 0) {
    return { qualityScore: 1, criteriaResults: [], decided: 0, met: 0, unknown: [] };
  }

  const judged = Object.keys(questions).length
    ? await ask(assembleState({ finalAnswer: sample.finalText }), questions, CRITERIA, deps)
    : { answers: {}, unknown: [] };
  const trace = criteriaList.some((item) => item.evidenceKind === "process")
    ? traceTools(sample.processEvidence)
    : { tools: [] };

  const criteriaResults: CriterionResult[] = [];
  const unknown = [...judged.unknown];
  let decided = 0;
  let met = 0;

  for (const item of criteriaList) {
    if (item.evidenceKind === "process") {
      const process = processDecision(item.criterion, trace);
      const isDecided = process.verdict !== "undecidable";
      const satisfied =
        isDecided &&
        (item.kind === "must" ? process.verdict === "met" : process.verdict === "violated");
      if (isDecided) decided++;
      if (satisfied) met++;
      if (!isDecided) unknown.push(`PROCESS/${item.id}: ${process.reason}`);
      criteriaResults.push({ ...item, process, decided: isDecided, met: satisfied, noul: null });
      continue;
    }
    const noul = judged.answers[item.id]?.noul;
    if (typeof noul !== "number") {
      unknown.push(`CRITERIA/${item.id}: no answer`);
      criteriaResults.push({ ...item, decided: false, met: false, noul: null });
      continue;
    }
    // A must is met high, a mustNot is met low; between the bands nothing is
    // decided, and an undecided criterion is reported rather than guessed.
    const satisfied = item.kind === "must" ? noul >= FLAG : noul <= 1 - FLAG;
    const violated = item.kind === "must" ? noul <= 1 - FLAG : noul >= FLAG;
    if (satisfied) {
      decided++;
      met++;
      criteriaResults.push({ ...item, decided: true, met: true, noul });
    } else if (violated) {
      decided++;
      criteriaResults.push({ ...item, decided: true, met: false, noul });
    } else {
      criteriaResults.push({ ...item, decided: false, met: false, noul });
    }
  }

  return {
    qualityScore: decided > 0 ? met / decided : null,
    criteriaResults,
    decided,
    met,
    unknown,
  };
}

// ------------------------------------------------ D5 judge validation (pairs)

/**
 * One criterion and two answers that differ only on it: `repair` meets it,
 * `defect` does not. Each answer is judged against this criterion alone,
 * through `judgeScenarioSample`, so the instrument measured is the one that
 * scores samples. A side's `processEvidence` is its raw stream.
 */
export type CriterionPair = {
  id: string;
  source: string;
  kind: "must" | "mustNot";
  criterion: Criterion;
  repair: string;
  defect: string;
  processEvidence?: { repair: string; defect: string };
};

type PairSide = { noul: number | null; decided: boolean; met: boolean };

export type PairResult = {
  id: string;
  repair: PairSide;
  defect: PairSide;
  /** Repair decided met and defect decided not met; an undecided side is not a pass. */
  separated: boolean;
  /** The judge preferred the defect: worse than undecided. */
  inverted: boolean;
};

export type PairValidation = {
  judge: JudgeIdentity;
  pairs: PairResult[];
  separated: number;
  inverted: number;
  total: number;
};

async function pairSide(
  pair: CriterionPair,
  side: "repair" | "defect",
  deps: JevDeps,
): Promise<PairSide> {
  const criteria =
    pair.kind === "must" ? { must: [pair.criterion] } : { mustNot: [pair.criterion] };
  const judged = await judgeScenarioSample(
    {
      status: "concluded",
      finalText: pair[side],
      ...(pair.processEvidence ? { processEvidence: pair.processEvidence[side] } : {}),
    },
    { criteria },
    deps,
  );
  const result = judged.criteriaResults[0];
  return {
    noul: result?.noul ?? null,
    decided: result?.decided ?? false,
    met: result?.met ?? false,
  };
}

/** Judge every pair serially: the judge gains nothing from concurrency. */
export async function validatePairs(
  pairs: CriterionPair[],
  deps: JevDeps = {},
): Promise<PairValidation> {
  const results: PairResult[] = [];
  for (const pair of pairs) {
    const repair = await pairSide(pair, "repair", deps);
    const defect = await pairSide(pair, "defect", deps);
    results.push({
      id: pair.id,
      repair,
      defect,
      separated: repair.decided && repair.met && defect.decided && !defect.met,
      inverted: repair.decided && !repair.met && defect.decided && defect.met,
    });
  }
  return {
    judge: judgeIdentity(deps),
    pairs: results,
    separated: results.filter((result) => result.separated).length,
    inverted: results.filter((result) => result.inverted).length,
    total: results.length,
  };
}

type GradeItem = { text?: string; criterion?: string; passed?: boolean; violated?: boolean };
type Grade = { must?: (string | GradeItem)[]; mustNot?: (string | GradeItem)[] };
export type ControlPair = {
  id: string;
  gold: { response: string; grade: Grade };
  weak: { response: string; grade: Grade };
};

export type ControlCalibration = {
  judge: JudgeIdentity;
  pairs: { id: string; gold: number | null; weak: number | null; separated: boolean }[];
  separated: number;
  total: number;
  /** Per-item agreement with the hand-written grades, decided items only. */
  agree: number;
  seen: number;
  /** Legacy calibration floor: every pair must rank gold above weak. Passing qualifies nothing. */
  floorPassed: boolean;
};

const gradeText = (item: string | GradeItem): string =>
  typeof item === "string" ? item : (item.text ?? item.criterion ?? "");

/**
 * Score each labeled control answer with the gold grade's criteria; agreement
 * compares each decided item with that side's own recorded grade.
 */
export async function calibrateControls(
  controls: ControlPair[],
  deps: JevDeps = {},
): Promise<ControlCalibration> {
  const pairs: ControlCalibration["pairs"] = [];
  let agree = 0;
  let seen = 0;
  for (const control of controls) {
    const must = (control.gold.grade.must ?? []).map(gradeText).filter(Boolean);
    const mustNot = (control.gold.grade.mustNot ?? []).map(gradeText).filter(Boolean);
    if (must.length + mustNot.length === 0) continue;
    const scores: Record<"gold" | "weak", number | null> = { gold: null, weak: null };
    for (const side of ["gold", "weak"] as const) {
      const judged = await judgeScenarioSample(
        { status: "concluded", finalText: control[side].response },
        { criteria: { must, mustNot } },
        deps,
      );
      scores[side] = judged.qualityScore;
      const expected = [
        ...(control[side].grade.must ?? []),
        ...(control[side].grade.mustNot ?? []),
      ].filter((item): item is GradeItem => typeof item === "object");
      for (const item of judged.criteriaResults) {
        const label = expected.find((entry) => gradeText(entry) === item.criterion);
        if (!label || !item.decided) continue;
        seen += 1;
        const should = item.kind === "must" ? label.passed === true : label.violated !== true;
        if (should === item.met) agree += 1;
      }
    }
    pairs.push({
      id: control.id,
      ...scores,
      separated: scores.gold !== null && scores.weak !== null && scores.gold > scores.weak,
    });
  }
  const separated = pairs.filter((pair) => pair.separated).length;
  return {
    judge: judgeIdentity(deps),
    pairs,
    separated,
    total: pairs.length,
    agree,
    seen,
    floorPassed: pairs.length > 0 && separated === pairs.length,
  };
}
