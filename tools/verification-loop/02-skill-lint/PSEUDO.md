# Phase 2: Skill lint

Grounded in: **01-anatomy-of-agent-skills §2-5** (the three balances, the 26 smells, the longitudinal persistence) · **jev-rules-design §B0-B4** · **03-harness §1 stage 2 (retrieval ≠ adherence)**. Paper licenses: the SKILL.md smells study (taxonomy + hybrid detection, F1 0.78 baseline to beat) · SkillsBench (≤3-module focus) · Skill Following `[S]`. Collection licenses: legacy C-06 rule-prose vendor portability and C-13 required activation name are rejecting input contracts, not prevalence-based semantic claims.

**Implemented: stage A only.** Stages B to E are specified here and have no code, so the codes defined under them are design vocabulary that nothing emits today: `RULE_UNVERIFIABLE`, `RULE_SCENARIO_INCOHERENT`, `COVERAGE_GAP`, `COVERAGE_MISSING_TYPE`, `RULE_CONFLICT`, and every smell, activation and verification score. A first implementation (six smells, routing, per-rule failability, rule-scenario coherence, rule conflicts) was removed on 2026-11-14: no `vloop` command ever called it and no question in it had separated a defect-versus-repair pair. Known limit recorded before removal: the rule-conflict pair battery failed to reproduce its discrimination under model drift (jev-audit 2026-09-10). Rebuilding a stage starts with its pairs, then a registry entry, then code.

## Inputs

- One SKILL.md (frontmatter + body) per evaluation; version stamped.
- Labeled ground truth for semantic smells (phase 0).

## Output

`{static: [smell...], semantic: [smell...], activation: score, verification: score, ruleVerifiability: [verdict...], verdict}`: a lint report. Never a merge/delete decision (constitution #4).

## Stage A: static tier (scripts, zero model cost)

```
staticSmells(fm, body) -> [smell...]
    # pure functions; each smell = one predicate
    nameLength > 64                     -> LSN
    descriptionLength > 1024            -> LSD
    !descriptionHas(what, when, keywords) -> CSD     # [what it does]+[when]+[keywords]
    !isThirdPerson(description)         -> NTPD
    containsXML(description)            -> XID       # injection vector: always reject
    containsBackslashPaths(body)        -> BP
    bodyWords > budget                  -> LSB
    !bodyHasHeadingNearTop(gotcha|warning|caveat) -> BG-candidate   # heuristic; semantic tier confirms
```

Any `XID` is a hard fail (security). Static findings never call the model tier.

### Stage A input integrity and local retrieval

These predicates operationalize the stated frontmatter/body input and the retrieval-to-adherence boundary. They report a malformed or unreachable input, not a semantic-smell probability or measured harm:

- `MISSING_SKILL_ENTRY`: the installed `SKILL.md` could not be read because it is absent. Internal `INDEX.md` documents do not substitute for an installed entry.
- `MISSING_NAME`: an installed entry declares no nonempty `name` in frontmatter. This preserves the legacy C-13 routing-identity requirement at `defect` severity, alongside existing `NAME_MISMATCH` and `MISSING_DESCRIPTION`; an internal INDEX remains outside the installed-entry contract. It does not restore the legacy 40-character description floor.
- `INVALID_FRONTMATTER`: an entry, rule, or auxiliary top-level Markdown document declares a frontmatter block outside the supported YAML subset (scalars, folded/literal blocks, flow/block sequences, one-level mappings), or has malformed quoting, indentation, duplicate keys, or no closing delimiter. Unknown syntax is not silently accepted. This is not cross-parser YAML parity.
- `UNBALANCED_FENCE`: a backtick or tilde Markdown fence is left open; otherwise a later instruction can be rendered as example code. Fence delimiters are recognized as Markdown lines, not incidental inline backticks.
- `UNROUTED_RULE`: a local rule is absent from both the entry's gate and its prose references. This is the mechanically observable MissingDecisionTree/retrieval case. Multiple deliberate references are legal; exact-once routing is not required.
- `UNRESOLVED_RULE_REFERENCE`: a local or collection rule pointer names no file. The caller supplies collection-reference existence observations; an unobserved foreign pointer is not declared broken. Rule filenames are canonicalized to `rules/<name>.md` once for both bare-key and path-key callers.
- `EMPTY_RULE` (`defect`): a rule file holds no non-whitespace text.

`LSB` read budgets apply separately to entry, rule prose, and total rule read load. `SKILL_BODY_TOO_LONG` reports entry bodies at 160 lines; `RULE_TOO_LONG` reports rule prose above 70 lines; `RULE_PROSE_TOO_LONG` reports prose at 450 words; `RULE_READ_TOO_LONG` reports total read load at 600 words. Authoring-rule evidence uses the existing 520/690 word budgets. `evidence-backed-review` uses 1050/1100: each of its five rules holds a whole review category, their obligation lists alone pass 450 words, and the one attempt to trim them (d5cdb65) had to restore seven cuts that deleted obligations. The alternative, splitting them again, was rejected because it undoes the merge of twelve rules into five and its routing would need a model run to check. Frontmatter is excluded, code examples are excluded from prose but included in total read load. All budget findings are report-only flaws, subject to the calibration clause. No minimum lines or minimum gate-row count is licensed.

`DESCRIPTION_OVER_CEILING` reports a description above 700 characters, the ceiling in `authoring-verifiable-skills/rules/activation-surface.md`; `DESCRIPTION_TOO_LONG` stays the 1024-character input limit. `SKILL_FILE_TOO_LARGE` reports a whole `SKILL.md` at 20,000 bytes: after a compaction Claude Code re-attaches each invoked skill cut at 20,000 characters, so anything past that point is lost for the rest of the session (superpowers v7.0.1, #2481), and bytes are the stricter measure for non-ASCII text. Both are report-only flaws.

### Collection authoring contracts (legacy C-check ports)

These C-style clauses protect explicit collection conventions. Unless identified as a rejecting input contract, each finding is a report-only `flaw`, not a semantic-smell verdict or demonstrated behavioral harm. Literal and lexical proxies remain visible as proxies; a valid alternative structure can still trigger them.

- **C-01 `RULE_METADATA_INVALID`:** protect rule identity and declared ownership. Every rule has parseable frontmatter and declares nonempty `id`, `owner`, `canonical`, `severity`, `references`; its id ends in `.<filename stem>`, starts with `<owner>.`, and owner equals the skill name. A malformed block fails even if its required fields preceded the error. Keys, parsing errors and string relationships are statically observable; values are not otherwise certified.
- **C-02 `RULE_BLOCKS_INVALID`:** protect the collection's navigable decision/action/verification shape. Literal line-start `Decision:`, `Use when:`, `Do:`, `Avoid:`, `Verify:` blocks occur in that order; optional `Exceptions:` and the `Example` prefix occur between Avoid and Verify. This is a syntax convention, not proof of adequate validation content; raw text, including examples, is inspected as in the legacy checker.
- **C-05 `UNRECIPROCATED_DEMARCATION`:** protect discoverable two-way local rule boundaries. A Decision block's unqualified `rules/<name>.md` pointer to another rule is named back in that rule's Decision block (ends at Use when); self and foreign pointers are excluded. The pointer relation is static, not a semantic collision judgment.
- **C-06 `RULE_VENDOR_COUPLING`:** preserve the legacy company/product and CI-vendor blacklist in rule instruction prose at rejecting `defect` severity. The legacy name lists and matching boundaries are retained: CI names use case-insensitive substring matching; company/product names use the legacy punctuation/identifier boundaries. Strip frontmatter and paired triple-backtick spans before scanning, so citations and worked examples are legal. This is a collection portability contract, not semantic proof of harmful coupling. Entry/auxiliary prose, package-manager names, URL/handle/suffix checks, and broader machine-path subclauses are not covered by this rule-only predicate; existing `BP` remains separate.
- **C-09 `HEDGED_GUIDANCE`:** screen optional-by-wording guidance using the legacy case-insensitive phrases: `consider using/adding/making/whether/the`, `you may/might want to`, `it is recommended`, `where appropriate`, `as needed`, `try to`, `if possible`, `generally speaking`. Scan entry and rules after removing paired triple-backtick spans; auxiliary Markdown is excluded as in the legacy checker. This blacklist is an observable lexical proxy, including quoted discussion and metadata, not proof of an unjustified escape hatch.
- **C-10 `RULE_STATUS_CLAIM`:** protect the collection convention that overall status belongs to the entry. A case-sensitive whole-word `PASS` anywhere in a rule, including examples, is observable; it is only a lexical proxy for a status claim.
- **C-15 `MISSING_DEFAULT_STANCE`:** protect a gate's explicit common-case instruction label. An entry table line pointing to `rules/<name>.md` or `INDEX.md` requires the literal bold `Default stance` label with at most 60 qualifier characters. Label presence is static; its location or instruction quality is not certified.
- **C-18 `GATE_ROW_TOO_DENSE`:** screen recognition load in two-column gate rows targeting backticked rule/INDEX paths (optional skill URI) or numbered § sections. More than eight nonempty semicolon/em-dash-separated left-cell alternatives fires. This faithful density proxy does not prove activation failure; missing literal tokens alone never fire.

## Stage B: semantic-smell fan-out (Jev, `noul` per smell)

```
semanticSmells(skill) -> [smell...]
    state = assembleState(skill.fullText, contextRules(smellVocabulary))   # full body, never fragments
    questions = [RationalizationLoophole, NoValidationStep, ExecuteWithoutPlan,
                 NeverAsksHuman, NoProgressTracking, MissingDecisionTree,
                 OptionBuffet, UndelegatedDetail, MissingCaveats, BuriedGotchas,
                 MissingExample, MissingTemplate, NoGuardrails, TimeSensitive, MissingUsageRules]
    return fanOut(state, questions).filter(present)
```

- Invariant (constitution #2): each smell question ships with a positive and negative labeled example in ground truth; per-smell precision/recall measured; a smell whose recall < agreed threshold is reported as _unknown_, not silently absent (honest `unknown`, field-notes #5).
- Budget: ~15 short `noul` items; oversized skill → split finding (LSB) instead of truncation.

## Stage C: activation adequacy (Jev, `score 0-4`)

```
activationAdequacy(description, taskPositives, taskNegatives) -> score
    # "Can a router with only this description decide both when to use AND when NOT to use this skill?"
    # validated against the activation eval's positive/negative scenario descriptions (textual form)
```

License: Confusing Skill Description (32% wild failure) + the routing-signal finding. False-positive control: near-miss negatives must be separated; if the instrument cannot, routing is _unknown_.

## Stage D: verification content (Jev, `score 0-4`)

```
verificationContent(body) -> score
    # 0 = one-shot output generation
    # 4 = explicit validation loop: how the agent verifies its own output,
    #     what to do on failure, when to stop or escalate to a human
```

License: No Validation Step (69% wild) + Never Asks Human (77%) + the playbook's verification-as-interface rule. A score of 0 is a phase-blocking report: _the skill defeats every downstream eval_.

## Stage E: rule verifiability (sampled fan-out, `choice` then `noul`)

```
ruleVerifiability(rules) -> [verdict...]
    for rule in rules:
        kind = classify(rule, [behavioral, style])          # style rules are exempt
        if kind == behavioral:
            verdict = noul("Can a concrete production change be named that would make this rule fail?")
    # license: NASA verifiability, applied per rule instead of per review opinion
```

Findings of this stage and of the rule fan-out that shares its call. Semantic ones are reported at probability 0.75 or above; a missing answer is an unknown, never a pass.

- `RULE_UNVERIFIABLE` (semantic `flaw`): no concrete production change can be named that would make the rule fail.
- `RULE_SCENARIO_INCOHERENT` (semantic `flaw`): the scenarios that name the rule do not test what its text says. Asked only when the rule has scenarios.
- `COVERAGE_GAP` (static `flaw`): the caller supplied a rule-to-scenario map and no scenario names this rule. Without the map nothing is reported.
- `COVERAGE_MISSING_TYPE` (static `flaw`): a rule with scenarios lacks one of the three expected types: `behavioral`, `counterscenario`, `adversarial`. An untyped scenario counts as `behavioral`.
- `RULE_CONFLICT` (semantic `note`): two rules cannot both be followed in a realistic situation. Candidate pairs are those with opposed modals (one forbids, the other allows) or three or more shared content words, the 25 highest-ranked by default. Screen-level: read both rules before acting on it.

## Phase-level invariant: the calibration clause (01-anatomy §5)

The smells vocabulary is a **lint report vocabulary**, not a law: no smell finding alone may block a release; findings become blocking only when the paired tier (phase 6) has demonstrated impact for that smell class. This is the audit's "prevalence ≠ harm" carried into code: `severity(smell) = prevalence × demonstratedImpact`: impact defaults to 0 until measured.

## Validation

- Re-run the instruments over the audited collection sample with its known findings (128-file ledger): instrument findings must recover the audit's confirmed defects (recall check) and not flag the audit's confirmed-clean rules (precision check).
- The smells paper's 238-skill public sample, where available, serves as an external anchor: prevalence orderings should be directionally consistent.
