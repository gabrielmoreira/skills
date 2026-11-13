---
id: typescript-configs.defaults-and-ownership
owner: typescript-configs
canonical: true
severity: hard-gate
references: [Twelve-Factor III, Secure by Default (OWASP)]
---

# Defaults and Ownership

Decision: **Allow a default only if omitting the setting still satisfies the documented production contract, and give each default exactly one owner.** Record the permitted range and why the chosen value is valid within it; test missing input and out-of-range input. Require values whose omission would select an environment, weaken security, or violate that contract. Environment-specific and security-bearing values belong to `skill://typescript-skills/typescript-security/rules/secrets-lifecycle.md`.

Use when:
- **A fallback is being added for a behaviour-tuning value.** A retry count, timeout, page size, cache TTL, display limit.
- **The same default appears in more than one module.**
- **Requiredness differs by mode, provider, stage, or flag.**
- **A broad config owns defaults for unrelated modules**, so nobody owns any of them.

Do:
- **Treat a default as production behaviour, not developer convenience.** It is what runs when nobody set the value.
- **Put each default in exactly one place**, next to the policy it expresses.
- **Keep a behaviour-tuning default beside the contextual module config** that owns that behaviour.
- **Require environment-specific and security-bearing values.** For a non-environment-specific public endpoint, apply only the explicit harmless production-correct default exception in secrets-lifecycle.
- **Promote to root config only for service-wide runtime facts.**

Avoid:
- **Duplicating a default in the schema and again in the caller.** They will disagree.
- **A fallback whose omission would select an environment, weaken security, or violate the documented production contract.**
- **A default that makes test behaviour look like production behaviour.**
- **Moving feature defaults into root config** just because raw values are parsed there.

Exceptions:
- **A production-safe behaviour default is fine**, documented and tested. Display limits, retry counts, timeouts, page sizes, cache TTLs.
- **A migration MAY keep a legacy default temporarily**, with an owner, tests, and a removal condition.
- **A service-wide fact MAY have a root-owned default** only where that default stays correct in production.

Example (one instance, not the set):

```ts
// Good: a production-safe behaviour default, owned once.
type EmailConfig = { timeoutMs: number; retryCount: number };

export function parseEmailConfig(env: NodeJS.ProcessEnv): EmailConfig {
  return {
    timeoutMs: parsePositiveInt(env.EMAIL_TIMEOUT_MS, 5000, "EMAIL_TIMEOUT_MS"),
    retryCount: parseNonNegativeInt(env.EMAIL_RETRY_COUNT, 3, "EMAIL_RETRY_COUNT"),
  };
}

// Out of scope here: these are security-bearing and must be required.
const wrong = {
  apiBaseUrl: env.API_BASE_URL ?? "http://localhost:3000",
  serviceToken: env.SERVICE_TOKEN ?? "test-token",
};
```

- **Both parsers reject empty, non-finite, fractional, and out-of-range supplied values; defaults apply only to missing input.**

Verify:
- **Check omission still satisfies the documented production contract.** Record the permitted range and why the chosen value is valid within it; test missing input and out-of-range input.
- **Confirm each default has one owner and one test.**
- **Check values whose omission would select an environment, weaken security, or violate that contract are required.**
- **Check root config owns only service-wide facts.**
