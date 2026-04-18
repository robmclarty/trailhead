# Lessons

Append-only log of friction points encountered while working in this repo. See `.claude/skills/post-friction-lesson/SKILL.md` for when and how to add entries.

New entries go at the top under today's date heading. Old entries are never edited or deleted — if the lesson becomes obsolete, add a new entry noting that, and link back.

---

## Format

```markdown
## YYYY-MM-DD

### Lesson: <short title>

**What happened:** <one or two sentences>

**What fixed it:** <what resolved the confusion>

**Potential next step:**
- [ ] rule: <propose an ast-grep rule>
- [ ] doc: <update conventions.md or architecture.md>
- [ ] structure: <open an ADR>
- [x] no action needed

**Related:** <PR, commit, rule id, or "none">
```

---

<!-- entries go below this line -->

## 2026-04-17

### Lesson: `pnpm check:full` fails on main with pre-existing fallow findings

**What happened:** While executing Plan A (trailhead-agentic-readiness), `pnpm check:full` failed after the `agents-md` commit with `dead-code (7 issues), dupes (2 clone groups)` from fallow. Reproduced on a clean main before the commit, so not caused by step 1.

**What fixed it:** Nothing yet. Continued with the plan because `pnpm check` (fast mode) stays green and the full-mode failures are orthogonal to the plan's scope.

**Potential next step:**

- [x] no action needed (triage fallow findings in a follow-up; not part of Plan A)

**Related:** Plan A commit `agents-md`
