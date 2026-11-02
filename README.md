# devin-skills-rules

Central repository of Devin skills and rules, packaged as Devin plugins. Teams can use it
without an org admin: install it at **personal** scope, or **require** it from another
repository's `.devin/config.json`.

Layout follows Cognition's
[team-marketplace-template](https://github.com/CognitionAI/team-marketplace-template).
Format reference: [Devin plugins](https://docs.devin.ai/cli/extensibility/plugins/overview).

## What's inside

```
.devin-plugin/plugin.json          central-standards: umbrella plugin, requires both plugins below
AGENTS.md                          short always-on note naming the plugins
plugins/
  engineering-baseline/
    .devin-plugin/plugin.json
    AGENTS.md                      always-on rule (PR "Standards applied" section)
    rules/python-style.md          glob rule, **/*.py
    rules/pr-checklist.md          model_decision rule, opening/updating PRs
    skills/hello-central/          install check: reports what loaded and from where
    skills/code-review/
  security-guardrails/
    .devin-plugin/plugin.json
    rules/secrets-handling.md      model_decision rule, credentials and .env files
    rules/dependency-changes.md    glob rule, package manifests
    skills/dependency-audit/
examples/                          .devin/config.json snippets for consumer repos
scripts/validate.mjs               layout check, run in CI
```

| Plugin | Rules | Skills |
| --- | --- | --- |
| `engineering-baseline` | AGENTS.md (always on), `python-style` (glob), `pr-checklist` (model decision) | `hello-central`, `code-review` |
| `security-guardrails` | `secrets-handling` (model decision), `dependency-changes` (glob) | `dependency-audit` |

Each rule and skill leaves a visible marker (a `Standards applied` line in PR descriptions,
or a closing line such as `Reviewed with engineering-baseline/code-review v0.1.0`), so you
can tell from a session's output which ones were used.

## Option A: install at personal scope (no admin needed)

1. In Devin, open **Customize → Plugins → Add plugin → From repository**.
2. Enter `dsalvadorjasin/devin-skills-rules`. Leave the subdirectory empty to get everything
   (the umbrella plugin pulls in both plugins), or enter `plugins/engineering-baseline` or
   `plugins/security-guardrails` to install just one.
3. Choose the personal scope ("for me") and confirm the security notice.
4. Start a new session and ask: `Run the hello-central skill.`

## Option B: require it from another repository

Add `.devin/config.json` to the repository that should use these standards:

```json
{
  "requiredPlugins": ["dsalvadorjasin/devin-skills-rules"]
}
```

To pull in a single plugin instead, use a `git-subdir` entry (see
[`examples/consumer-config-single-plugin.json`](examples/consumer-config-single-plugin.json)):

```json
{
  "requiredPlugins": [
    {
      "source": "git-subdir",
      "url": "https://github.com/dsalvadorjasin/devin-skills-rules.git",
      "path": "plugins/security-guardrails"
    }
  ]
}
```

Every cloud session that clones that repository installs the plugins at session start.

## Requirements and behaviour

- **Access:** this repo is private. Sessions fetch it through the Git integration of the org
  the session runs in, so that integration must be able to read this repo. If it can't, the
  session reports `Plugin repository not found or not accessible` and continues without it.
- **Updates:** merging to `main` is the release; new sessions pick it up. Pin to a commit
  `sha` when you want to control rollout.
- **Precedence:** enterprise > org > repo > personal. A higher level can forbid a plugin that
  a repo or a user asks for.

## Adding a skill or rule

- Skill: `plugins/<plugin>/skills/<name>/SKILL.md` with `name` (same as the folder) and
  `description` frontmatter.
- Rule: `plugins/<plugin>/rules/<name>.md` with `trigger` (`always_on`, `model_decision`,
  `glob` or `manual`) and `description`. Glob rules need `globs` as a YAML list; a
  comma-separated string installs but the rule is skipped.
- New plugin: add `plugins/<name>/.devin-plugin/plugin.json` and a `git-subdir` entry in the
  root `.devin-plugin/plugin.json`.
- Bump the plugin's `version` and run `node scripts/validate.mjs` before opening a PR.
