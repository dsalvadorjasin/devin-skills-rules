---
name: code-review
description: Review a diff, branch or pull request for correctness, safety, tests and style. Use when asked to review code or a PR.
---

# Code review

1. Get the change set: the PR diff, or `git diff --merge-base <base-branch>`.
2. Read each changed file in full, not only the changed lines.
3. Check, most severe first:
   - **Correctness**: logic errors, unhandled edge cases, off-by-ones, races, broken invariants.
   - **Safety**: secrets in code, injection, missing permission checks, unvalidated input.
   - **Tests**: is the new behaviour covered? Were tests weakened to make them pass?
   - **Style**: consistency with the surrounding code, naming, dead code.
4. Report findings grouped as `blocker`, `should-fix` and `nit`, each with a `file:line`
   reference. Say explicitly when a category has no findings.
5. End the review with `Reviewed with engineering-baseline/code-review v0.1.0`.
