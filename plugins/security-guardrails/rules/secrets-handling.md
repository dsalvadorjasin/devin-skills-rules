---
trigger: model_decision
description: Apply when code or config handles credentials, API keys, tokens, passwords, connection strings or .env files.
---

Secrets handling (security-guardrails):
- Never commit a secret, even in tests, fixtures or examples. Read it from the environment
  or the secret manager the project already uses.
- Commit a `.env.example` with placeholder values; keep `.env` in `.gitignore`.
- Never print or log secret values; log only the name of the variable.
- If you find a secret already committed, stop and tell the user. Do not rewrite git history yourself.
- List `security-guardrails/secrets-handling` under `Standards applied` in the PR description.
