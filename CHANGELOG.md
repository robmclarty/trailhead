# Changelog

## v0.0.1 — initial release — 2026-04-17

### Added
- Initial pnpm workspace scaffold with `apps/`, `packages/`, `tools/`, `tools/ast-grep/rules/`, `docs/`, and `templates/`.
- `pnpm check` pipeline wiring tsc, oxlint, ast-grep, knip, fallow, agnix, and vitest.
- Claude Code skills for repo workflows, including a `version` skill for cutting releases.
