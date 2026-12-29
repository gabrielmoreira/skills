# How this is built

Why the skills in this repository have the shape they do, and what the checks
protect. You do not need any of this to use them. Read it before adding one.

The rules themselves live in the `authoring-verifiable-skills` skill. This is the
reasoning behind them. How a change to a skill is measured is in
[refining-skills.md](refining-skills.md).

## Two failures, both silent

**A skill that does not activate does nothing.** A skill nobody has watched fail
proves nothing. Neither one announces itself: both look exactly like a skill that
works, which is why everything here is arranged around catching them.

## The anatomy

**A skill is a router over rules.**

```txt
SKILL.md              frontmatter, core principle, and the gate
rules/<name>.md       one decision each, in five blocks
evals/manifest.ts     the scenario files, and which are held out for confirmation
evals/fixtures/<id>/  the workspace a scenario runs in
```

**Each rule states one decision, in this order.**

```txt
Decision:   what to choose, in one sentence
Use when:   the conditions, as things you can see
Do:         the choice
Avoid:      the failure it prevents
Verify:     a check that can come back negative
```

**Three layouts are legal.**

- **Routed.** An entry file plus `rules/`, one rule per gate row. The default.
- **Flat.** An entry file alone, for a skill with a single topic.
- **Multi-topic.** An entry routing to topic directories, each of them routed.
  This is the one case where a separate `INDEX.md` earns its extra hop.

## The gate is not a checklist

**The table maps something an agent can see to the one file that decides.** A rule
opens when its row's signal is present, and not otherwise.

**An index whose default is "read them all" is a table of contents with extra
steps.** Measured before the indexes were folded into the entry files, walking
every rule of the largest skill cost eleven reads and roughly 8,600 tokens, and a
three-line change paid exactly what a nine-hundred-line change paid.

**The left column carries evidence, not vocabulary.**

| Bad, a concept        | Good, something visible                         |
| --------------------- | ----------------------------------------------- |
| anti-corruption layer | a provider SDK type appearing in business logic |
| lifecycle management  | `SIGTERM` arriving while jobs are in flight     |
| error taxonomy        | a retry loop that retries a stable 400          |

## Shape carries readability, not vocabulary

**Measured against the two most-used reference collections**, this collection
already used shorter words and fewer abstract nouns, and still read heavier.
Shape was the entire difference.

|                         | prose share | bullets  | bold spans | clauses per sentence |
| ----------------------- | ----------- | -------- | ---------- | -------------------- |
| the references          | 37 to 57%   | 15 to 97 | 22 to 50   | 1.04 to 1.12         |
| this collection, before | 56 to 99%   | 9 to 20  | 0 to 7     | 1.53                 |

- **A paragraph listing things is a list.** Items joined by "and", "or", or a
  semicolon are rows, and converting them is most of the work.
- **Every bullet opens with a bold lead-in.** A reader who reads only the bold
  must still get the argument.

## Ordering, strength, naming

- **Order by expected impact, highest first.** Impact is how often a rule fires
  multiplied by what it costs when missed. A reader who stops after the first
  item should have got the most valuable thing in the file.
- **Budget the uppercase keywords.** An absolute phrasing pushed a model to apply
  full ceremony to a small task five times out of five, while the same task with
  no guidance was classified correctly five times out of five. The absolute
  suppressed a discrimination the model made natively.
- **Where a name refuses to come, check the scope rather than the thesaurus.**
- **Collision costs more than abstraction.** Being the fifth skill named around
  "review" on a machine carrying hundreds is what loses activation.
- **Write a `description` in the folded block form (`>-`).** Three skills once
  carried an unquoted `": "` in theirs, which a strict YAML parser rejects
  outright. The folded form takes colons and quotes without escaping.

## A description cannot reach a catalogue nobody opens

**Two model families were given the same nine skills.** One opened them
unprompted. The other listed all nine correctly when asked, then went straight
to editing without opening any. Same scenario each time:

| what changed                                                     | opened the skill |
| ---------------------------------------------------------------- | ---------------- |
| nothing                                                          | 0 of 3           |
| the description, rewritten so the trigger is the first clause    | 0 of 2           |
| a standing instruction to check for skills, in the system prompt | 0 of 3           |
| the same instruction, in the user's turn                         | 3 of 4           |

**Only the position moved it**, so the trigger does not live in the collection,
and portability across model families is not established. Small numbers: one
skill, one scenario. The contrast is stark; it is not a law.

## What the checks are

One command line, `tools/verification-loop/vloop.ts`, documented in
[its README](../tools/verification-loop/README.md).

| Command                             | What it shows                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run lint`                      | `vloop lint all`: static checks over skills, rules, prompts and eval criteria, and each scenario's answer checker run on a right and a wrong answer |
| `bun run check`                     | `vloop verify all`: the same, plus every stored eval manifest and contract                                                                          |
| `bun test tools/verification-loop/` | the tools themselves, offline                                                                                                                       |
| `vloop compare <selector>`          | two versions of a skill on the same scenarios, with a real agent                                                                                    |

The first three call no model. Two skills add invariants of their own:
`node skills/evidence-backed-review/evals/invariants.mjs`, and
`node evals/run-evals.ts` from inside `skills/typescript-skills/`.

**A clean run says the files are well formed and each answer checker tells its two
examples apart.** It says nothing about
whether a skill changes what an agent does. Only a comparison can, and its limits
are in [refining-skills.md](refining-skills.md) and in the README's
[What is not proved](../README.md#what-is-not-proved).
