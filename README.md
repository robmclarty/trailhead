# Trailhead

A pnpm workspace for TypeScript/Node projects, built to be navigated and edited primarily by LLMs.

This repo is both the Trailhead scaffold and the home for its ongoing development. If you cloned it to start a new project, see `docs/trailhead/README.md` for scaffold context and the clone-and-rename workflow.

## Get started

```bash
pnpm install
pnpm check   # verify the pipeline works
```

`pnpm check` is the single feedback loop: type-check, lint, structural lints, markdown lint, dead-code scan, and tests, in parallel, under ~10 seconds. Variants: `check:fast`, `check:full`, `check:json`. See `tools/check/README.md`.

## Layout

```text
apps/          deployable programs
packages/      libraries
packages/config/  shared tsconfig, vitest presets
tools/         dev-time scripts (check runner, scaffolders, ast-grep rules)
docs/          architecture, conventions, decisions, lessons
docs/trailhead/  scaffold-specific context (delete when deriving a new project)
.claude/       Claude Code skills
templates/     scaffolds for new packages/apps
```

## Scaffolds

- `pnpm scaffold:package <name>` — new library under `packages/`
- `pnpm scaffold:app <name>` — new deployable under `apps/`

## Pointers

- `CLAUDE.md` / `AGENTS.md` — operational guidance for agents
- `docs/architecture.md` — why things are where they are
- `docs/conventions.md` — code style and structural rules
- `docs/decisions/` — ADRs (append-only)
- `docs/task-protocol.md` — external-harness artifact contract
- `docs/trailhead/` — scaffold identity and design history

## License

MIT. See LICENSE.
