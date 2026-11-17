# TypeScript Composition Topic Index

**Use this topic when deciding which dependencies exist, how long they live, or which runtime implementation gets selected.**

**This table is a gate, not a checklist.** Match the left column against what you can see in the code.

- **Read all gate rows; open only the rule files whose visible conditions apply.** If several apply, state the primary decision and why each additional rule is needed.

| If you see... | Read |
| --- | --- |
| provider, client, or adapter selected or built inside behavior code; a test that cannot control a dependency the code discovers internally; several entrypoints wiring the same dependencies | `skill://typescript-skills/typescript-composition/rules/composition-root.md` |
| singleton, cache, pool, memoization, request scope; a dependency capturing credentials, tenant, user, or a transaction; state leaking between tests | `skill://typescript-skills/typescript-composition/rules/dependency-scope.md` |
| ready dependency versus factory: a factory whose product never varies, a dependency that needs per-call input to build, or one opened and closed around a single operation | `skill://typescript-skills/typescript-composition/rules/ready-instance-vs-factory.md` |
| logger, tracer, or exporter construction | `skill://typescript-skills/typescript-observability/INDEX.md` and `skill://typescript-skills/typescript-composition/rules/composition-root.md` |

**Default stance.** Assemble runtime choices at the edge, and pass ready dependencies inward unless construction must vary per call.

**Edges.**

- **Retry and cancellation mechanics belong to async.**
- **Redaction belongs to security.**
- **What goes inside an assembled unit belongs to coding standards.**
