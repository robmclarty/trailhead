# Research and design

The companion doc explaining *why* this repo looks the way it does. Read this once; don't load it into the LLM's context on every task. `CLAUDE.md` and `docs/architecture.md` are the operational docs; this is the archaeology.

---

## The problem

Working with an LLM on a codebase has two dominant cost centers that weren't present when humans wrote everything:

1. **Context-window tax.** The LLM needs to load enough of the repo into its context to understand what it's editing. Every token spent on understanding the structure is a token not spent on the actual work. Performance degrades as context fills, so this tax is double — it costs both money and accuracy.

2. **Feedback-loop cost.** When the LLM makes a mistake, the time to discover and fix it determines how many iterations fit in a session. A 30-second test cycle with a clear error message is ten times more useful than a five-minute cycle with ambiguous output. An LLM that can run `check` and get back a precise error in eight seconds can self-correct; one that has to wait a minute for ambiguous output starts confabulating.

An LLM-first repo optimizes for both. A human-first repo optimizes for developer ergonomics first and feedback loops second — which is fine for humans because humans hold context across sessions and build mental models that stay hot. LLMs don't. The repo has to do the work that a human's memory does.

The design principles this repo encodes:

| Principle                             | How it shows up                                        |
|---------------------------------------|--------------------------------------------------------|
| Predictable structure                 | Four-folder layout, single entry per package, ast-grep enforcing it |
| Fast deterministic feedback           | `pnpm check` under 10s, parallel, quiet-on-success     |
| Codified friction                     | `docs/lessons.md` + ast-grep rules that grow           |
| Style lives in linters, not prompts   | `CLAUDE.md` stays short, linters handle the rules      |
| One way to do anything                | Scaffolder for new packages, no drift from hand-copying|

---

## Language choice: TypeScript, Python, or Go

The user builds mostly TypeScript/Node, so this was leading the witness. But the question is worth answering honestly — because if Python or Go were materially better for LLM work, the template should reflect that.

### Token economy

A January 2026 head-to-head by Manish Singh (Towards AI) had Claude Code generate a key-value store with TTL expiration in Python, Go, and TypeScript. Python used the fewest tokens for the initial implementation; Go used ~4x more. But the story changed on iteration — for concurrency-heavy work, Go's explicitness about goroutines meant first-pass correctness was higher, so Python's lead was partially eaten by debugging. For graph algorithms, Python won cleanly (3.8M tokens vs 15.6M for Go across three runs).

The takeaway from the benchmark: token efficiency depends much more on first-pass correctness than on language verbosity. A verbose language with a strong type system (TypeScript) often beats a concise language without one (Python) on non-trivial work because the LLM can't leave type errors for later.

### Feedback loops

This is where TypeScript dominates. The typechecker runs in seconds, produces precise errors, and catches whole classes of mistakes that Python's duck typing would punt to runtime. When an LLM writes a function that returns the wrong shape, `tsc` tells it exactly which call sites break. In Python, the same mistake shows up as a runtime `AttributeError` somewhere else.

Go has types too, but Go's type system is deliberately simple — it catches null-ish mistakes but doesn't express much structure. TypeScript's structural types, discriminated unions, and inference are a richer feedback signal.

### Training data

Python has the most raw volume. TypeScript has the most *code-shaped* volume — short utility modules, framework idioms, backend services, frontend components. Both are well-represented enough that the LLM isn't guessing idioms. Go is third but not far behind.

### Conclusion

TypeScript for this template. The tradeoffs:

- **Pick Python instead** if: your project is primarily algorithmic/scripting/data-pipelines, the verbosity tax is real for pure compute, and you don't need the type system
- **Pick Go instead** if: your project is high-concurrency network code, first-pass correctness on goroutines matters more than token count, and you want a single static binary
- **Pick TypeScript** if: you need one language for scripts + CLIs + servers + libraries + possible frontends, and the type system will pay for its own verbosity through fewer debug iterations

The Medium piece from Thomas Landgraf in late 2025 made the related argument that TypeScript's *branded types* are a teaching tool for the LLM — once you encode meaning into types (e.g. `CustomerId` branded as `string`), the model uses them correctly in new code without being told. This is a specific flavor of the general "types are a cheap prompt" argument, and it doesn't have an equivalent in Python or Go.

---

## Monorepo choice: pnpm workspaces, NX, Turborepo, Bun, Yarn

### What the monorepo tools actually do

- **npm/yarn/pnpm workspaces** — package manager-level support. Define a workspace, cross-link internal packages, one lockfile. Nothing else.
- **Turborepo** — build task orchestrator. Dependency-aware caching, parallel task execution, remote cache. Runs on top of a package manager's workspaces.
- **NX** — build task orchestrator + opinionated project generators + plugin system + distributed cache. Much more than Turborepo; also much more to learn.
- **Bun workspaces** — Bun's equivalent to pnpm, faster install, but less mature at monorepo scale.

### What this template picked

pnpm workspaces alone, no Turborepo, no NX.

Reasoning:

1. **Solo developer + AI-first workflow.** NX's value comes from team-scale caching and conventional generators. Both matter less when there's one human and the LLM handles most of the repetition. The scaffolders in `tools/scaffold/` cover the ~5% of NX generator value that actually matters here.

2. **Turborepo buys parallel task execution.** The `check` pipeline already does this at the task level via `Promise.all` over subprocesses. At small repo sizes (< 20 packages), Turborepo's overhead outweighs its benefit. When the repo gets big, adding Turborepo is a one-file config change.

3. **The user already uses NX at Minga.** Part of the point of this template is to compare — NX is rich and opinionated; this is lean and opinionated. Different tradeoff, same care.

4. **pnpm's strict `node_modules` is an LLM feature.** It prevents phantom dependencies — you can't import a package that isn't declared in your `package.json`. That constraint is exactly the kind an LLM benefits from; drift happens faster with hoisted `node_modules`.

Bun is the most tempting upgrade path. Its test runner, package manager, and runtime are all genuinely fast, and its monorepo story is improving. As of April 2026 it's not quite at pnpm's maturity for monorepos and Bun's TypeScript support sometimes surprises you in places that require debugging. pnpm is the boring correct answer right now; watch this closely.

### TypeScript project references

This is a real choice, separate from the workspace choice. The options:

- **Single root `tsconfig.json`** that covers the entire repo. Simple, but the typechecker reloads the world on every change.
- **Project references** with per-package `tsconfig.json` files. Composite builds, incremental, matches workspace boundaries.

Project references win on incremental check times, which matters when `pnpm check` is the inner loop. The tradeoff is scaffolder complexity — new packages have to register themselves in the root `references` array. The scaffolder handles it; the cost is hidden.

---

## Tool-by-tool choices

### vitest over jest, mocha, node:test

- **jest** is the default, but it's slow for Node-only projects, the ESM story is still awkward in 2026, and Vitest-API-compatible means you can migrate later if needed anyway.
- **mocha** requires a separate assertion library and a lot of config for TypeScript. Not starter-friendly.
- **node:test** is built into Node 22+. Interesting option, but the tooling ecosystem (coverage, watch mode, reporters, snapshots) is thinner than Vitest's. When it's at parity, reconsider.

Vitest's killer feature for this template is `--changed` mode. `pnpm check` (fast mode) runs only tests related to changed files since HEAD~1, which keeps the inner loop fast even as the test suite grows.

### oxlint over ESLint, Biome

- **ESLint** is the incumbent. It's slow, the config is painful, and the 2026 migration path is Rust-based alternatives anyway.
- **Biome** is a real contender — it's a single tool for lint and format, fast, actively maintained. Its rule coverage is smaller than oxlint's.
- **oxlint** ships with ~720 built-in rules, 50-100x faster than ESLint, imports existing ESLint configs via `@oxlint/migrate`. Actively adding type-aware rules.

The choice between oxlint and Biome comes down to whether you want one tool (Biome: lint + format) or separate tools (oxlint: lint only, format is editor-on-save). For LLM-first workflows, separating them is cleaner — the LLM doesn't need to think about format at all, and the check pipeline doesn't need to run the formatter. Editor-on-save owns format; `pnpm check` doesn't touch it.

### ast-grep over eslint-plugin-custom-rules

Project-specific lints are high-value (they encode the repo's decisions) and low-volume (you accumulate maybe 30 over the life of a project). The tool that writes them should be:

- Easy enough that you can propose a new rule in five minutes
- Fast enough to run every check cycle
- Expressive enough to match AST structure, not just regex over source

ast-grep checks all three. Writing a rule is YAML + a pattern; running is sub-second; the matcher is tree-sitter-based AST. Custom ESLint plugins require a real plugin project with build steps — that's the wrong cost structure for rules that grow organically.

### knip + fallow: complementary, not duplicative

Both analyze unused code. They specialize:

- **knip** is a TypeScript-aware project-graph analyzer. It understands your entry points, follows imports, reports unused files, unused exports, unused dependencies, and missing dependencies. Deep but slow-ish (seconds on a moderate repo).

- **fallow** is a Rust-native syntactic analyzer. It finds dead code, duplication across the codebase (via suffix arrays), circular dependencies, complexity hotspots, and architecture boundary violations. Sub-second, no Node.js runtime, no TypeScript compiler invoked.

fallow's "architecture boundary violations" feature is useful specifically because of this template's `apps/` vs `packages/` distinction — you can declare that `packages/*` must not import from `apps/*`, and fallow enforces it. Knip doesn't do that.

They run together in `check:full`, both gate on failure. In `check:fast` neither runs — they're second-line analysis, not inner-loop.

### agnix: validating the agent configs themselves

This is the newest piece of the stack and possibly the most overlooked. agnix lints CLAUDE.md, SKILL.md files, MCP configs, hooks, and cursor rules. It catches things like:

- Generic instructions that waste context window ("Be helpful and accurate" — Claude already knows)
- Invalid skill names
- Hooks with dangerous shell patterns
- Missing required fields in MCP config
- Stale references

For a repo where `.claude/skills/` is a first-class directory, letting agent configs drift silently is the kind of mistake that erodes the whole workflow over months. agnix makes config rot a loud check failure.

---

## The CLAUDE.md strategy

### Why short beats long

The humanlayer.dev research from November 2025 found that frontier thinking LLMs follow ~150-200 instructions with reasonable consistency, and smaller models fewer. Instruction-following decays linearly (frontier) or exponentially (small models) as count increases, and it decays *uniformly* — the LLM doesn't drop the newest instructions first, it gets worse at all of them.

Claude Code's built-in system prompt uses ~50 instructions. Your CLAUDE.md is competing with that budget, plus every tool's description, plus skill files that get loaded, plus any user messages. A 500-line CLAUDE.md eats the budget that the model would otherwise spend on *your task*.

So: keep CLAUDE.md to things only context can teach. Where things live. What the workflow is. What decisions are settled. No code style — that's the linter's job, with a feedback loop of seconds and no context-window cost.

### Hierarchical CLAUDE.md files

Claude Code picks up child `CLAUDE.md` files when working in that subtree. The template puts a single root one, with hooks for package-level ones if they become worth it. Rule of thumb: don't add a package-level CLAUDE.md until the package has context that's genuinely non-obvious from the code. Most packages won't need one.

### The pointer pattern

The root CLAUDE.md does a lot of "for X, see `docs/Y.md`." This is deliberate — the model loads `docs/Y.md` only when it needs it, rather than paying for it on every conversation. You pay the cost once, per relevant task, instead of every session.

---

## The adaptive loop

The repo has three escalating mechanisms for absorbing friction:

```text
lesson  →  rule     →  decision
cheap      moderate    expensive
always     when        when
           it'll       layout
           repeat      is wrong
```

The `post-friction-lesson` skill exists because *the first-line response to confusion should be cheap*. If the only option were "open an ADR," people would never do it and confusion would just be tolerated. Making lessons free-to-add keeps them flowing.

The skill's entry format has a checklist of next steps — lesson + no-action, lesson + propose rule, lesson + doc update, lesson + structural change. The checklist forces an explicit decision about whether this particular confusion warrants escalation, instead of treating every friction event as equally important.

Over time, the repo develops an immune system — patterns that caused confusion twice become rules; rules catch the third occurrence before a human ever sees it; the CLAUDE.md stays short because the linters absorb the knowledge.

This is the entire thesis behind the template. An LLM working alone drifts. An LLM working in a repo that codifies its own lessons doesn't.

---

## What was considered and rejected

### Turborepo

Covered above — too much machinery for solo + small-repo. Add when it hurts, not preemptively.

### Biome for lint + format

Would collapse oxlint and Prettier into one tool. Tempting. Rejected because oxlint's rule coverage is bigger and the template already treats format as an editor concern.

### A code formatter in the check pipeline

Every LLM-coding guide from 2025-2026 suggests using a Stop hook or pre-commit formatter. This template deliberately doesn't. Reasoning: formatting should be invisible — editor-on-save — and adding it to the check pipeline both slows the loop and gives the LLM a signal it doesn't need. If you want a hard gate, add Lefthook/Husky/simple-git-hooks per-project.

### A Dockerfile template

Deploy is per-app and per-target. A base Dockerfile template would either be wrong for most apps or over-engineered. When an app needs Docker, add it to that app's folder.

### A CI config (GitHub Actions)

Same reasoning. The repo declares what `pnpm check:full` does; CI is three lines of "install pnpm, install deps, run check:full" that vary based on which CI provider the consumer uses. Left out deliberately.

### Class-based patterns for dependency injection

The functional style doesn't mean you can't have dependency injection — it means DI looks like "pass dependencies as function arguments" rather than "resolve them from a container." For most Node apps, this is cleaner anyway. For complex DI needs, you can still have a wiring module that constructs things and passes them in; no class required.

### A database layer in the template

Stack-agnostic below the TypeScript layer. Drizzle, Prisma, Kysely, raw pg — different apps want different things. Adding one would force the choice on every consumer.

---

## Operating the template

Cloning it looks like:

```bash
git clone <this> my-project
cd my-project
rm -rf .git && git init
# edit package.json name; find/replace @app/ scope if desired
pnpm install
pnpm check                        # verify baseline works
pnpm scaffold:package core        # start building
```

The first hour in a new project from this template should feel like no setup and immediate building. That's the benchmark — if the first hour has friction, the template has a bug and the fix goes in `docs/lessons.md` on that project, then back into the template on the next version bump.

---

## What changes from here

This doc is not a spec; it's a snapshot of reasoning as of April 2026. The specific tool choices will rot. The principles — predictable structure, fast feedback, codified friction, conventions-in-linters — should outlast the tools.

When a tool in this stack gets replaced (Bun matures, oxlint releases type-aware features that make ast-grep redundant for some rules, Vitest gets out-competed, Node's built-in test runner catches up), the replacement should be evaluated against the principles. "Is faster" is not enough. "Keeps the inner loop under 10s on a growing repo, enforces our specific decisions, fails clearly and quietly when appropriate" — that's the bar.
