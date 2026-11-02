---
name: hello-central
description: Install check for the central skills-and-rules repo. Use when asked to check, test or verify that the central-standards / engineering-baseline / security-guardrails plugins are installed or loaded.
---

# hello-central

Confirms where the central-standards plugins were loaded from. Do not change any files.

1. Reply with the line `hello-central OK - engineering-baseline v0.1.0`.
2. Give the full path of this SKILL.md (the skill's base directory). The path shows how the
   plugin was installed (for example a plugin cache folder named after the GitHub repo).
3. List which of these are in your context right now, and say for each one whether it is
   present or missing:
   - always-on rule from `engineering-baseline` (AGENTS.md, PR `Standards applied` convention)
   - rules `python-style`, `pr-checklist` (engineering-baseline)
   - rules `secrets-handling`, `dependency-changes` (security-guardrails)
   - skills `hello-central`, `code-review` (engineering-baseline), `dependency-audit` (security-guardrails)
