---
id: typescript-error-handling.define-app-error-semantics-early
owner: typescript-error-handling
canonical: true
severity: default
references: [App-level error contract design, RFC 9457 Problem Details, W3C Trace Context, ULID / UUID v7]
---

# Define App Error Semantics Early

Decision: **Settle app-owned error semantics before several modules invent incompatible shapes: one `AppError` base, two families under it, a stable `code` for everything finer.** Which fields carry those semantics belongs to `skill://typescript-skills/typescript-error-handling/rules/error-shape-and-metadata.md`.

Use when:
- **Several modules create, classify, log, or expose the same failures.**
- **Ad hoc failure shapes are spreading.** Raw strings, vendor errors, one-off result variants.
- **Required diagnostic or correlation data keeps getting lost** on the way out.
- **A new package needs to exchange failures with an existing one.**

Do:
- **Split expected from unexpected failures into two families under one base.**
  - `BusinessError`: a rule or the caller's input refused the operation, and the caller can act on it.
  - `SystemError`: the system could not do it, and only the system or an operator can change that. It is logged with its redacted `cause`.
- **The family decides log or not; it does not decide exposure or retry.** What the outside sees is mapped by `code` at the boundary, and retry is classified per code in `skill://typescript-skills/typescript-error-handling/rules/error-classification.md`.
- **Carry finer meaning in a stable app-owned `code`**, not in more subclasses.
- **Scale the contract to its actual consumers.** A script may need only `Error` and `cause`.
- **Keep the runtime `cause` for in-process diagnostics**, and serialize only an explicit safe projection.
- **Make always-required creation data required in the constructor**, so it cannot be forgotten.
- **Put a shared contract in a dependency-neutral module** where packages must exchange it.

Avoid:
- **Designing an error framework for a small local script.**
- **Treating any of these as the durable contract.**
  - Class identity below the two families.
  - Message text.
  - An HTTP status.
  - A vendor code.
- **A third family or a subclass per code** before a consumer branches on it.
- **An optional-everything error object**, which lets a creator omit the context that mattered.
- **Mixing propagation styles casually inside one package.**

Exceptions:
- **A single-module script MAY use `Error` and `cause` alone.** That is the contract, and it is enough.
- **A library MAY expose only codes**, leaving the families to the application that consumes it. A published package checked across installed copies needs an exported guard, not a bare `instanceof`.

Example (one instance, not the set):

```ts
// Two families, one base; the code carries the rest.
abstract class AppError extends Error {
  abstract readonly code: string;
}

class BusinessError extends AppError {
  readonly code: "card_declined" | "order_closed";
  constructor(code: BusinessError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

class SystemError extends AppError {
  readonly code = "payment_unavailable";
  constructor(cause: unknown) {
    super("Payment provider failed", { cause });
  }
}
```

- **Add correlation data or a protocol projection** only once a caller or a boundary needs it.

Verify:
- **Check the model is no larger than its current consumers require.**
- **Check every thrown app failure is exactly one family** once the families exist, and its code is stable and app-owned.
- **Check no consumer reads the family as permission to expose a message or to retry.**
- **Check no public projection exposes internal or vendor data.**
- **Check a new module reuses the contract** rather than inventing a parallel one.
