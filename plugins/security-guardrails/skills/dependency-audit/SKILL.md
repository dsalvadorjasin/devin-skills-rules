---
name: dependency-audit
description: Audit a project's dependencies for known vulnerabilities and outdated packages. Use when asked to audit, scan or check dependencies or for vulnerable packages.
---

# Dependency audit

Read-only: do not upgrade anything unless the user asks.

1. Find the manifests (`package.json`, `requirements*.txt`, `pyproject.toml`, `pom.xml`,
   `build.gradle*`, `go.mod`).
2. Run the matching audit tool, installing it locally if missing:
   - npm: `npm audit --json`
   - Python: `pip-audit` (or `pip-audit -r requirements.txt`)
   - Maven: `mvn org.owasp:dependency-check-maven:check`
   - Go: `govulncheck ./...`
3. Report a table: package, current version, issue (CVE/GHSA id), severity, fixed version.
   Put critical and high first. Say explicitly when nothing was found.
4. Suggest the smallest upgrade that fixes each critical/high finding.
5. End with `Audited with security-guardrails/dependency-audit v0.1.0`.
