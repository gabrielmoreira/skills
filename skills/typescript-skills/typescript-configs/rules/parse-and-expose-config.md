---
id: typescript-configs.parse-and-expose-config
owner: typescript-configs
canonical: true
severity: hard-gate
references: [Parse don't validate, Twelve-Factor III (Config)]
---

# Parse and Expose Config

Decision: **Parse, don't validate**: turn unknown config into typed values at the boundary. This rule owns parsing, requiredness, schema choice, and failure shape. Who receives which slice belongs to `skill://typescript-skills/typescript-configs/rules/contextual-config.md`.

Use when:
- **Code reads unknown runtime values.** `process.env`, CLI args, raw config files.
- **A value is claimed rather than checked.** A `!`, an `as`, a bare `Number(...)`, or string truthiness.
- **Feature modules read env directly.**
- **Config names mirror provider or env names** instead of module meaning.
- **A few fields turn into many**, or a mode makes fields conditionally required.
- **A framework config object passes through feature modules unchanged.**

Do:
- **Collect raw values in one boundary module.** Never let `process.env` reach behaviour code.
- **Parse deliberately into real types.**
  - Booleans and numbers.
  - URLs and durations.
  - Enums and arrays.
  - Required fields.
- **Escalate only as the shape demands.**
  - A manual parser in one boundary.
  - The framework entrypoint, where the framework owns loading.
  - A schema parser, for typed shape and consistent failure reporting.
  - A discriminated union, once a mode makes fields conditionally required.
- **Expose config named by module or capability**, and pass it inward.
- **Split loading/verification from pure parsing when the same module performs both.** Move feature policy to its owning contextual config when unrelated features need different defaults or decisions. Use line count only to prompt a read, not to decide the split.

Avoid:
- **Reading `process.env` from a behaviour module.**
- **Exporting a raw env map as application config.**
- **A non-null assertion or a cast standing in for validation.**
- **`||` where `0`, `false`, or an empty string are valid.** Use `??` for missingness.

Exceptions:
- **A config-boundary test MAY set env**, provided it restores it.
- **A migration MAY introduce a seam before full parsing.**
- **A framework provider MAY be the raw source boundary**, as long as feature modules do not consume its broad shape.

Example (one instance, not the set):

```ts
type EmailConfig = { secretRef: string; timeoutMs: number; retryCount: number };

export function parseEmailConfig(env: NodeJS.ProcessEnv): EmailConfig {
  const secretRef = env.EMAIL_SECRET_REF;
  if (!secretRef) throw new Error("EMAIL_SECRET_REF is required");
  return {
    secretRef,
    timeoutMs: parsePositiveInt(env.EMAIL_TIMEOUT_MS, 5000, "EMAIL_TIMEOUT_MS"),
    retryCount: parseNonNegativeInt(env.EMAIL_RETRY_COUNT, 3, "EMAIL_RETRY_COUNT"),
  };
}
```

- **Keep the parser pure**, per `skill://typescript-skills/typescript-configs/rules/validation-vs-verification.md`. No I/O, no network, no secret fetch.
- **Parse secret source configuration separately from resolved values.** For a pointer, validate the reference in the parser and resolve it during startup. For an explicitly supplied secret value, accept it in the secret-loading input, validate its presence there, and pass the resolved credential only to its consuming adapter; do not include it in broad parsed config. Secret loading belongs to `skill://typescript-skills/typescript-security/rules/secrets-lifecycle.md`.

Verify:
- **Search for `process.env` outside the config boundary and its tests.**
- **Test parsed values, requiredness, defaults, and the failure shape.**
- **Check callers use the returned type**, not the raw env shape.
