# Trailhead-specific lessons (archive)

Friction log entries that are about developing **trailhead the scaffold** rather than any project that derives from it. Entries here flow with the scaffold; they do not propagate to downstream projects when `docs/trailhead/` is deleted.

Ongoing lessons for the project *using* trailhead live in `docs/lessons.md` at the repo root. Keep this file for scaffold-specific friction only.

Format matches `docs/lessons.md`.

---

## 2026-04-17

### Lesson: `pnpm check:full` fails on main with pre-existing fallow findings

**What happened:** While executing Plan A (trailhead-agentic-readiness), `pnpm check:full` failed after the `agents-md` commit with `dead-code (7 issues), dupes (2 clone groups)` from fallow. Reproduced on a clean main before the commit, so not caused by step 1.

**What fixed it:** Nothing yet. Continued with the plan because `pnpm check` (fast mode) stays green and the full-mode failures are orthogonal to the plan's scope.

**Potential next step:**

- [x] no action needed (triage fallow findings in a follow-up; not part of Plan A)

**Related:** Plan A commit `agents-md`
