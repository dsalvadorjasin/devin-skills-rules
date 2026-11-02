---
trigger: model_decision
description: Apply when opening or updating a pull request.
---

PR checklist (engineering-baseline):
- Title: short, imperative, no ticket noise (e.g. "Add retry to the export job").
- Description sections, in order: `Summary` (what and why, 2-4 lines), `Testing`
  (commands you ran and their result), `Standards applied`.
- Keep one concern per PR; split unrelated changes into separate PRs.
- List `engineering-baseline/pr-checklist` under `Standards applied`.
