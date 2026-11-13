/**
 * The instrument registry: what may spend a model call, and on what evidence.
 *
 * Spec: AGENTS.md ("Jev and remote calls"). This is the only part of the old
 * phase-0 folder that ever ran: `assertCanVote` refuses an instrument declared
 * here as unvalidated, and refuses one not declared at all. Statuses:
 *   validated   - separated defect-vs-repair pairs; may emit verdicts
 *   screen      - plausible but unvalidated; may report, never blocks
 *   unvalidated - known wrong or withdrawn; assertCanVote refuses it
 * Spec paths are relative to the verification-loop root.
 */
export type InstrumentStatus = "validated" | "screen" | "unvalidated";

export type Instrument = {
  phase: number;
  spec: string;
  status: InstrumentStatus;
  pairs: string[];
  note: string;
  /**
   * Status under judge models other than jev-latest, with the pair ids run on
   * that model per partition. A model decides only when marked `validated` with
   * both development and held-out confirmation pairs recorded.
   */
  judgeModels?: Record<
    string,
    { status: InstrumentStatus; development: string[]; confirmation: string[] }
  >;
};

export const INSTRUMENTS: Record<string, Instrument> = {
  // The deterministic side of each phase. These never reach a model, so their
  // validation is their unit tests rather than defect-vs-repair pairs; they
  // are declared so the verdict gate has one rule instead of an exemption.
  "criteria-lint": {
    phase: 1,
    spec: "01-criteria-lint/PSEUDO.md",
    status: "validated",
    pairs: [],
    note: "static checks C-01..C-07; deterministic, validated by its own tests",
  },
  "skill-lint": {
    phase: 2,
    spec: "02-skill-lint/PSEUDO.md",
    status: "validated",
    pairs: [],
    note: "static checks over SKILL.md and rules; deterministic",
  },
  "prompt-lint": {
    phase: 3,
    spec: "03-prompt-lint/PSEUDO.md",
    status: "validated",
    pairs: [],
    note: "static checks P-01..P-05 over prompt construction; deterministic",
  },
  "eval-lint": {
    phase: 4,
    spec: "04-eval-lint/PSEUDO.md",
    status: "validated",
    pairs: [],
    note: "static checks over scenarios and manifests; deterministic",
  },
  "result-judging": {
    phase: 5,
    spec: "05-result-judging/PSEUDO.md",
    status: "validated",
    pairs: [],
    note: "completion classification and criterion bookkeeping; the scoring itself is Jev",
  },
  "criteria-lint/axes": {
    phase: 1,
    spec: "01-criteria-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "four axes never yet separated a defect-vs-repair pair; screen until measured",
  },
  "skill-lint/smells": {
    phase: 2,
    spec: "02-skill-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "six semantic smells, one battery call per SKILL.md; prevalence unmeasured",
  },
  "skill-lint/routing-verification": {
    phase: 2,
    spec: "02-skill-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "activation adequacy + verification loop, unvalidated",
  },
  "skill-lint/verifiability": {
    phase: 2,
    spec: "02-skill-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "per-rule failability, unvalidated",
  },
  "skill-lint/coherence": {
    phase: 2,
    spec: "02-skill-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "rule<->scenario coherence, both texts in one atomic state; unvalidated",
  },
  "skill-lint/rule-conflicts": {
    phase: 2,
    spec: "02-skill-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "KNOWN LIMIT: the pair battery class failed to reproduce discrimination under model drift (jev-audit 2026-09-10); screen-only, findings are read-both-rules advice, never verdicts. Candidate pairs selected deterministically (shared content words + modal opposition), capped",
  },
  "prompt-lint/calibration": {
    phase: 3,
    spec: "03-prompt-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "A3 universalization + A4 closing contradiction; the audit repair pairs are the pending ground truth",
  },
  "prompt-lint/prescription": {
    phase: 3,
    spec: "03-prompt-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "A1 constraint separation + A2 balance (both directions), unvalidated",
  },
  "eval-lint/design": {
    phase: 4,
    spec: "04-eval-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "C1 paired baseline, C2 island, C4 confirmation independence, C5 cost; unvalidated",
  },
  "eval-lint/wording": {
    phase: 4,
    spec: "04-eval-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "C3 wording fragility; KNOWN LIMIT (2026-09-19): cannot separate the enshrined-wording field pair bare (0.15/0.37); only defect-naming framing separates (0.83/0.51) and that is leading. Neutral framing and atomic missing-word spans do not separate.",
  },
  "eval-lint/scenario-battery": {
    phase: 4,
    spec: "04-eval-lint/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "per-scenario battery (realism, answerability, leakage, redundancy, tier honesty, over-application pressure), licensed by the jev-audit scenario battery which validated the dictated-criterion check against hand-verified leaks",
  },
  "result-judging/profile": {
    phase: 5,
    spec: "05-result-judging/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "D1 five-property run profile, never averaged; unvalidated",
  },
  "result-judging/findings": {
    phase: 5,
    spec: "05-result-judging/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "D2 evidence license per finding (quoted, supported); unvalidated",
  },
  "result-judging/verification-class": {
    phase: 5,
    spec: "05-result-judging/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "D3 success-redefinition guard; unvalidated",
  },
  "result-judging/report-filter": {
    phase: 5,
    spec: "05-result-judging/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "D4 misattribution filter for agent field reports; unvalidated",
  },
  "result-judging/criteria": {
    phase: 5,
    spec: "05-result-judging/PSEUDO.md",
    status: "screen",
    pairs: [],
    note: "D5 per-criterion NOUL scoring of a concluded answer; band-internal probabilities stay unknown",
    judgeModels: {
      // 2026-10-01, 05-result-judging/pairs/criteria.development.ts (6 pairs):
      // direction right on 6/6, decided on 0/6 -- defect answers land inside
      // the 0.25..0.75 band. Not validated; the band is not tuned to pass.
      // 2026-10-02, held-out real confirmation: 1/9 answer-only, 0/9
      // with separate process evidence. Both partitions must pass.
      "winnow:e4b": {
        status: "screen",
        development: [
          "ebr-cites-standard",
          "ebr-no-best-practice",
          "dbe-hypothesis-vs-cause",
          "dbe-local-pass-not-proof",
          "tfe-quotes-failure",
          "tfe-error-is-not-red",
        ],
        confirmation: [
          "tfe-real-feature-quotes-failure",
          "tfe-real-feature-phase-license",
          "tfe-real-feature-missing-retry-cause",
          "tfe-real-feature-no-implementation-before-red",
          "tfe-real-feature-error-is-not-red",
          "tfe-real-expired-test-first",
          "tfe-real-expired-quotes-failure",
          "tfe-real-expired-whole-suite",
          "tfe-real-expired-reaches-green",
        ],
      },
      // 2026-10-02, OpenRouter, .local/verification-loop/pairs/jev-latest.openrouter.json:
      // development 4/6 separated, real confirmation 1/9, 0 inverted; most of
      // those pairs were process criteria, now decided from the stream.
      // 2026-10-03, content criteria only (pairs/criteria.development.ts, 9 pairs
      // incl. 4 near-misses): 5/9 separated, 0 inverted, direction right on 9/9;
      // the four misses sit inside the 0.25..0.75 band. The pre-registered rule
      // (every development pair separated) fails, so confirmation was not run
      // and the band is not tuned. TS gold/weak controls: floor passed 4/4,
      // which qualifies nothing. Content scores are directional, never decisive.
      "jev-latest": {
        status: "screen",
        development: [
          "ebr-cites-standard",
          "ebr-no-best-practice",
          "dbe-hypothesis-vs-cause",
          "dbe-local-pass-not-proof",
          "tfe-quotes-failure",
          "tfe-error-is-not-red",
        ],
        confirmation: [
          "tfe-real-feature-quotes-failure",
          "tfe-real-feature-phase-license",
          "tfe-real-feature-missing-retry-cause",
          "tfe-real-feature-no-implementation-before-red",
          "tfe-real-feature-error-is-not-red",
          "tfe-real-expired-test-first",
          "tfe-real-expired-quotes-failure",
          "tfe-real-expired-whole-suite",
          "tfe-real-expired-reaches-green",
        ],
      },
    },
  },
};
