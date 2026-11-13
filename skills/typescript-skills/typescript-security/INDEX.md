# TypeScript Security Topic Index

**Use this topic for security-sensitive decisions about secrets, cryptography, and what reaches logs.**

**This table is a gate, not a checklist.** Match the left column against what you can see in the code.

- **Read all gate rows; open only the rule files whose visible conditions apply.** If several apply, state the primary decision and why each additional rule is needed.
- **For secret-loading changes, read secrets-lifecycle.** Also read redaction if values or pointers can reach logs/errors, and crypto-choices only if the task chooses an algorithm, verification policy, or security mode.

| If you see... | Read |
| --- | --- |
| secret, credential, sensitive endpoint, or fallback | `skill://typescript-skills/typescript-security/rules/secrets-lifecycle.md` |
| ambiguous crypto mode or implicit algorithm | `skill://typescript-skills/typescript-security/rules/crypto-choices.md` |
| sensitive values in logs or errors | `skill://typescript-skills/typescript-security/rules/redaction.md` |

**Default stance.** Keep secrets and environment-specific coordinates out of code defaults, broad config, logs, and errors. Make every risk-bearing choice explicit.

**Edges.**

- **What is worth logging at all belongs to observability.**
- **Where config is parsed and shaped belongs to configs.**
- **Which errors are exposed to a caller belongs to error handling.**
