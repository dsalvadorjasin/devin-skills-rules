---
trigger: glob
description: Apply when creating or editing Python files.
globs:
  - "**/*.py"
---

Python style (engineering-baseline):
- Add type hints to every new or changed function signature.
- No bare `except:`; catch the specific exception and handle or re-raise it.
- Use `pathlib.Path` for file paths and `logging` (not `print`) in library code.
- New behaviour gets a pytest test next to the existing tests.
- List `engineering-baseline/python-style` under `Standards applied` in the PR description.
