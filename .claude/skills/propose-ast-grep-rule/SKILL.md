---
name: propose-ast-grep-rule
description: Propose and add a new ast-grep rule to the project. Use when you notice a pattern-level mistake in the codebase that would repeat, or when a convention from docs/conventions.md isn't yet enforced by a linter. This is how the repo's lint suite grows.
allowed-tools: Read, Edit, Write, Grep, Glob, Bash(pnpm exec oxlint*), Bash(pnpm exec ast-grep*), Bash(pnpm check*)
---

# propose-ast-grep-rule

Adds a new structural lint rule to `tools/ast-grep/rules/`. This is the repo's primary adaptive mechanism — when a pattern causes confusion twice, it becomes a rule.

## When to use this skill

- You caught yourself or the user making the same mistake twice
- You found a code pattern that violates `docs/conventions.md` but isn't enforced
- oxlint doesn't have a rule for it, or the existing rule is too broad
- The pattern is expressible structurally (AST shape), not just textually

## When NOT to use this skill

- The check is better done with TypeScript types (let `tsc` handle it)
- oxlint already has a rule — enable that instead
- It's a one-off — wait for a second occurrence before committing to a rule
- The "rule" is really a style preference with no functional impact — style is the formatter's job, not the linter's

## The two-evidence threshold

**Don't propose a rule from a single example.** One occurrence could be an accident; a rule is a commitment. The threshold for promoting friction to a rule is:

- You've seen the pattern fail twice in different contexts, OR
- The pattern is in `docs/conventions.md` and went un-enforced

If you hit the threshold from a single dramatic incident (the one time it caused a production bug), add an entry to `docs/lessons.md` first and tag it — when you see it again, promote it.

## Steps

1. **Describe the pattern plainly.** Write two code samples: one that should fail the rule, one that should pass. Put them in your scratchpad before you touch YAML.

2. **Check for existing coverage.**
   ```bash
   pnpm exec oxlint --rules  # list what oxlint enforces
   ```
   Use the Grep tool (or `rg "kind:" tools/ast-grep/rules/`) to see what's already there. If coverage exists and is wrong, *fix the existing rule*. Don't stack new rules on top.

3. **Draft the rule.** Create `tools/ast-grep/rules/<kebab-id>.yml`. Required fields:
   ```yaml
   id: <kebab-id>                  # must match filename
   language: TypeScript
   severity: error                 # or warning for advisory rules
   message: "<one-line summary>"
   note: |
     <why the rule exists, what to do when it fires,
      when it's legitimate to suppress>
   rule:
     <the structural pattern>
   files:
     - "apps/**/*.ts"
     - "packages/**/*.ts"
   ignores:
     - "**/*.d.ts"
     - "**/dist/**"
     - "**/node_modules/**"
   ```

4. **Iterate in the playground.** Paste the rule and your two samples into https://ast-grep.github.io/playground.html. Verify the fail-sample fails and the pass-sample passes.

5. **Scan the repo.**
   ```bash
   pnpm exec ast-grep scan --rule-id <kebab-id>
   ```
   Expect some real hits — that's what the rule is for. For each hit:
   - If the code should be fixed, fix it in the same commit as the rule
   - If the code is a legitimate exception, add the path to the rule's `ignores` *with a comment* explaining why
   - If too many legitimate exceptions pile up, the rule is wrong — go back to step 3

6. **Write the `note:`** carefully. The note is what a future LLM will read when the rule fires on its code. A good note answers three questions:
   - Why is this pattern wrong?
   - What's the replacement pattern?
   - When is suppression legitimate?

7. **Update `docs/lessons.md`** to record what prompted the rule. Link the lesson to the rule id.

8. **Run `pnpm check`.** Confirm the new rule plus any code fixes land cleanly.

## Rule-writing tips

- **Prefer `kind:` over `pattern:`** when possible — kind-based rules are more precise and tolerate more syntactic variation. `pattern: "class $X { $$$ }"` is fragile; `kind: class_declaration` is robust.
- **Use `not:` sparingly.** Negated rules are harder to read and debug. Prefer a narrower positive rule.
- **Test the edge cases you care about.** Template literals, async functions, JSX, generics — AST matching can be surprising.
- **Set `severity: warning` if the rule has occasional false positives.** Errors block commits; warnings inform. Don't block commits for a rule you're not confident in.

## Anti-patterns

- Writing a rule so specific it only catches the one case that annoyed you. Rules should generalize.
- Writing a rule that duplicates oxlint. Use oxlint's rule with configuration instead.
- Silently deleting a rule because it fires on code you don't feel like fixing. If the rule is consistently wrong, open an ADR under `docs/decisions/` and discuss the convention it enforces.
