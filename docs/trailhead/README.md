# Trailhead (scaffold identity)

Everything under `docs/trailhead/` is **scaffold-specific** — identity, history, and design rationale for Trailhead itself. When you derive a new project from this scaffold, delete this entire directory and reset the root `README.md`, `LICENSE`, `CHANGELOG.md`, and `package.json:name`. Everything outside `docs/trailhead/` is neutral infrastructure and can flow with upstream updates.

Files here:

- `README.md` — this file; the scaffold's public README and philosophy
- `research-and-design.md` — archaeology; why this stack and layout
- `lessons.md` — friction log for trailhead-the-scaffold (distinct from the root `docs/lessons.md`, which is for whichever project uses the scaffold)

---

## What this is

Clone it, rename it, start building. The repo is an *empty container primed to grow* — all the conventions, feedback loops, and adaptive mechanisms an LLM needs to work efficiently are already in place. You don't pay the "set up tooling" tax on every new project, and the LLM doesn't pay the "figure out this codebase" tax every time you start a session.

## The philosophy

LLMs work best when:

1. The structure is **predictable**, so the model can locate code without reading everything
2. The feedback loop is **fast and deterministic**, so mistakes surface in seconds not minutes
3. Friction points are **recorded and codified**, so the same confusion doesn't happen twice
4. Tone-of-voice rules live in **linters**, not in the prompt, so the context window stays free for actual work

This repo encodes all four.

## Quick start

```bash
# clone and rename
git clone <this> my-new-project
cd my-new-project
rm -rf .git && git init

# install, wire up Claude
pnpm install
pnpm check   # verify the pipeline works

# build something
pnpm scaffold:package my-first-lib
# ... ask Claude to implement it ...
pnpm check
```

## What's in the box

| Tool       | Role                                                     |
|------------|----------------------------------------------------------|
| pnpm       | Package manager with workspaces                          |
| TypeScript | Strict, ESM, project references for incremental builds   |
| vitest     | Unit tests, colocated with source                        |
| oxlint     | Primary JS/TS linter (Rust-fast, 700+ rules)             |
| ast-grep   | Project-specific structural lint rules that grow over time |
| knip       | Unused files, exports, dependencies                      |
| fallow     | Dead code, duplication, complexity, architecture boundaries |
| agnix      | Lints CLAUDE.md, AGENTS.md, skill files                  |
| tsc        | Type checking                                            |

Single entry point: `pnpm check`. Everything runs in parallel where safe.

## Layout

```text
apps/          deployable programs
packages/      libraries (can be published)
packages/config/  shared tsconfig, vitest presets
tools/         dev-time scripts (check runner, scaffolders, ast-grep rules)
docs/          architecture, conventions, decisions, lessons
.claude/       Claude Code skills
templates/     scaffolds for new packages/apps
```

## The adaptive loop

When Claude hits friction while working in this repo, three mechanisms let the repo absorb the lesson:

1. **`docs/lessons.md`** — append-only friction log
2. **`tools/ast-grep/rules/`** — YAML rules that grow into a project-specific lint suite
3. **`docs/decisions/`** — ADRs for structural changes

Claude is instructed to use these rather than silently work around confusion. Over time the repo becomes sharper for your style.

## Why TypeScript

See `research-and-design.md` (alongside this file) for the full writeup, but briefly:

- Abundant, high-quality training data
- Type system is the tightest feedback loop available to an LLM
- One language covers scripts, servers, CLIs, and web frontends
- Node.js is fast enough for anything that isn't throughput-bound

For pure algorithmic/scripting work where TypeScript's verbosity becomes a tax, consider Python instead. For high-concurrency network services where first-pass correctness matters more than token economy, consider Go. Details and benchmarks in the design doc.

## License

MIT. See LICENSE.
