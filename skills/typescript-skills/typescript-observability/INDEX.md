# TypeScript Observability Topic Index

**Use this topic when code must explain production behaviour** without leaking data or tying owned logic to a telemetry vendor.

**This table is a gate, not a checklist.** Match the left column against what you can see in the code.

- **Read all gate rows; open only the rule files whose visible conditions apply.** If several apply, state the primary decision and why each additional rule is needed.
- **Logging against tracing.** Logging answers what happened at one point. Tracing answers how one operation moved across boundaries.
- **Read redaction before either**, whenever the context might carry something sensitive.

| If you see... | Read |
| --- | --- |
| vague, noisy, or unactionable logging; a branch that matters in production leaving no breadcrumb; a failure log without operation, safe identifier, or reason; logs that cannot be correlated across modules | `skill://typescript-skills/typescript-observability/rules/meaningful-logging.md` |
| tracer, span, exporter, propagation, distributed context; a vendor telemetry SDK imported by owned code; a library that must emit telemetry | `skill://typescript-skills/typescript-observability/rules/tracing-boundary.md` |
| secrets, tokens, headers, payloads, or personal data in logs | `skill://typescript-skills/typescript-security/rules/redaction.md` |
| SDK construction, exporter selection, lifecycle | `skill://typescript-skills/typescript-composition/rules/composition-root.md` and `skill://typescript-skills/typescript-composition/rules/dependency-scope.md` |

**Default stance.**

- **Name request operations and record their important outcomes from the first implementation.** Use structured logs initially.
- **Add spans when a stated diagnostic question needs duration or parent/child/cross-boundary correlation.**
- **Keep tracing SDK setup and exporters at the bootstrap edge whenever spans are used.**

**Edges.**

- **What must never reach a log belongs to security.**
- **Where the SDK is constructed belongs to composition.**
- **Whether a failure is worth reporting at all belongs to error handling.**
