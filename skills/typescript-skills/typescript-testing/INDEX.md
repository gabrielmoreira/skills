# TypeScript Testing Topic Index

**Use this topic when a change needs tests that protect behaviour without freezing incidental implementation.**

**This table is a gate, not a checklist.** Match the left column against what you can see in the change.

- **Read all gate rows; open only the rule files whose visible conditions apply.** If several apply, state the primary decision and why each additional rule is needed.
- **Style against contracts.** Style decides where the test goes and what it looks like. Contracts decide what it is allowed to assert.
- **Read both before a risky refactor.** Characterize the behaviour first, then change the structure.

| If you see... | Read |
| --- | --- |
| new test, unfamiliar style, naming, a new runner, mocking tool, or E2E layer, or where coverage should reach | `skill://typescript-skills/typescript-testing/rules/local-test-style.md` |
| refactor, brittle assertion on private names or call order, uncertain or undocumented existing behaviour, public contract question | `skill://typescript-skills/typescript-testing/rules/contracts-and-characterization.md` |
| tests reading or mutating `process.env`, config read at import time, or a config parser under test | `skill://typescript-skills/typescript-testing/rules/config-in-tests.md` |
| bootstrap or composition-root wiring, a test inspecting wiring internals, or a startup smoke test | `skill://typescript-skills/typescript-testing/rules/composition-root-tests.md` |

**Default stance.** Test caller-visible behaviour and boundary contracts. Follow the local style, characterize uncertain behaviour before a risky refactor, and use a lighter proof where a test would only mirror wiring.

**Edges.**

- **A coverage number is a consequence, never the target.** When coverage fails without a behavior change, inspect the uncovered caller-visible paths and the gate/configuration change. Add a test only for an identified unprotected behavior. If the failure is caused by metric configuration or incidental line movement, report that cause instead of adding line-execution tests.
- **How config is parsed and shaped belongs to configs.**
- **What the composition root assembles belongs to composition.**
- **Which errors a caller can distinguish belongs to error handling.**
- **Whether a boundary needs a mapper at all belongs to boundaries.**
