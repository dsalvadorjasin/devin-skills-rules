---
trigger: glob
description: Apply when adding, removing or upgrading dependencies in a package manifest or lock file.
globs:
  - "**/package.json"
  - "**/requirements*.txt"
  - "**/pyproject.toml"
  - "**/pom.xml"
  - "**/build.gradle"
  - "**/build.gradle.kts"
  - "**/go.mod"
---

Dependency changes (security-guardrails):
- Prefer well-established libraries; do not adopt a release published in the last 14 days.
- Pin exact versions (or use the lock file the project already has) and commit the lock file.
- Do not add a dependency for something the standard library or an existing dependency already does.
- In the PR description, list each added or upgraded dependency with its version and why it is needed.
- List `security-guardrails/dependency-changes` under `Standards applied`.
