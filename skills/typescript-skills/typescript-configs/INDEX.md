# TypeScript Configs Topic Index

**Use this topic when unknown runtime values become typed application configuration.**

**Start at the shape the application actually has.**

| Consumer or ownership shape | Start with |
| --- | --- |
| All consumers share the config fields | One local config |
| Consumers need different fields | Contextual config projections |
| A module owns repeated defaulting or cross-field decisions | A module config factory |
| Another package consumes the config | A published config contract |
| Framework-owned loading | Framework entrypoint |

**This table is a gate, not a checklist.** Match the left column against what you can see in the code.

- **Read all gate rows; open only the rule files whose visible conditions apply.** If several apply, state the primary decision and why each additional rule is needed.
- **Parse against contextual.** Parse owns turning unknown into typed. Contextual owns who receives which slice.
- **Defaults against secrets.** A behaviour-tuning value may have a production-safe default. Require environment-specific and security-bearing values. For a non-environment-specific public endpoint, apply only the explicit harmless production-correct default exception in secrets-lifecycle.

| If you see... | Read |
| --- | --- |
| `process.env`, CLI args, a raw config file, untyped config; a `!`, an `as`, or a bare `Number(...)` on a config value | `skill://typescript-skills/typescript-configs/rules/parse-and-expose-config.md` |
| broad `AppConfig` passed everywhere; a test building unrelated config to reach one module | `skill://typescript-skills/typescript-configs/rules/contextual-config.md` |
| schema doing network, file, or cloud checks; a resource name rebuilt from a stage string | `skill://typescript-skills/typescript-configs/rules/validation-vs-verification.md` |
| default, fallback, requiredness, ownership; the same default in two modules | `skill://typescript-skills/typescript-configs/rules/defaults-and-ownership.md` |
| secret-bearing fallback | `skill://typescript-skills/typescript-security/rules/secrets-lifecycle.md` |
| feature flag, mode, repeated raw flag check, a stage name standing in for behaviour | `skill://typescript-skills/typescript-configs/rules/feature-decisions.md` |
| scattered env reads or risky migration | `skill://typescript-skills/typescript-configs/rules/migration.md` |

**Default stance.** Parse unknown values once, then pass the smallest typed config each consumer needs. Respect framework conventions, and keep external verification separate from shape parsing.

**Edges.**

- **Secret values and environment coordinates belong to security.**
- **How long a config-derived dependency lives belongs to composition.**
- **How tests supply config belongs to testing.**
- **What a parse failure looks like to a caller belongs to error handling.**
