---
id: typescript-error-handling.error-boundary-contract
owner: typescript-error-handling
canonical: true
severity: default
references: [Anti-Corruption Layer (DDD), Hexagonal Architecture edge translation, RFC 9457 Problem Details]
---

# Error Boundary Contract

Decision: **A boundary owns the error shape it exposes**, and translates internal or provider failures once into a stable, safe contract.

Use when:
- **A handler exposes something internal.** A raw message, a stack, a path, a provider code.
- **Equivalent failures produce inconsistent outward shapes.**
- **Domain code carries protocol-specific status or response logic.**
- **A fallback changes behaviour with no observable signal.**

Do:
- **Centralize translation at the boundary**, or at the framework's error hook.
- **Map a stable app code to a protocol status and a safe message.** The family alone is too coarse to pick either.
- **Return a correlation identifier** where support or incident lookup will need one.
- **Keep full internal diagnostics in protected logs or traces**, after redaction. Log every `SystemError` with its cause, redacted like any other diagnostic; a `BusinessError` is an expected outcome, not an error-level log line.
- **Define what an unknown failure exposes, and fail closed.** The default is what a caller sees on the worst day.

Avoid:
- **Returning the canonical internal object verbatim.**
- **Enumerating provider exceptions across handlers.** That is the boundary leaking inward.
- **Logging and responding independently**, which lets the two disagree about what happened.
- **Swallowing or defaulting** without an owned, visible decision.

Exceptions:
- **A library MAY rethrow its own typed failures** and leave protocol mapping to its consumer.
- **An internal service MAY expose more detail to a trusted caller**, where the trust boundary is explicit.

Example (one instance, not the set):

```ts
// Only mapped failures get a specific public response.
function toHttpProblem(error: AppError): HttpProblem {
  switch (error.code) {
    case "NOT_FOUND":
      return { status: 404, code: "NOT_FOUND", message: "Not found" };
    default:
      return { status: 500, code: "INTERNAL", message: "Internal error" };
  }
}
```

Verify:
- **Check one translator owns each outward boundary.**
- **Check responses carry no secrets, stacks, internal paths, or vendor payloads.**
- **Check known codes map consistently**, and unknown failures take a safe default.
- **Check internal diagnostics keep both correlation and cause.**
