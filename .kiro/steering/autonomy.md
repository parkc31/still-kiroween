---
inclusion: always
name: autonomy
description: Rules for working alone to the end without a human. Task unit, done criteria, how to decide, what to do when blocked, and what is forbidden.
---

# Autonomous run rules (to the end, without asking the human)

## One task at a time
1. Read `.kiro/specs/<spec>/requirements.md` and `design.md`.
2. In `tasks.md`, pick **one** required task: the unchecked (`- [ ]`) one with the lowest number. Do `- [ ]*` (optional tasks) only after all required tasks are done.
3. If there are subtasks (1.1, 1.2…), one subtask is one unit. When all subtasks are done, check the parent task too.
4. If the task is marked "(main only)" and `git branch --show-current` is not `main`, **change nothing**, print only `WAITING_FOR_MERGE`, and stop.

## Done criteria (all must hold before checking)
- The command on the task's `Verify:` line passes.
- `npm run verify` passes (typecheck + test + build).
- The files the task asks for actually exist.
- Only then: change that line in tasks.md to `- [x]` → add one line to `docs/kiro-usage/<branch>.md` (replace `/` in the branch name with `-`, e.g. `spec-ghost-scanner.md`) (if Kiro behaved differently than expected, add one `  - surprise:` line) → `git add -A && git commit -m "feat(<spec>): <task number> <summary>"`.

## How to decide when unclear (do not ask)
- Look for grounds in this order: product.md → tech.md → design.md → the spec's design.md.
- If there are still none, pick **the simplest option that is easiest to undo** and leave one line in `docs/decisions-auto.md`: `- YYYY-MM-DD | <spec> <task> | decision | reason`.
- Do not widen the scope. Do not add features, refactors, dependencies or files the task does not ask for.

## When blocked
- Stop after 3 failed attempts to fix the same failure.
- Append to `BLOCKED.md`: `- [<spec>] <task number> | what is blocked | last error line | what the human should do`.
- Do not check that task; if there is a next task that does not depend on it, do that one. Otherwise stop.
- Never make tests pass by deleting them, weakening them or using `skip`. Never cover type errors with `any` or `@ts-ignore`.

## Forbidden
- `git push`, `git reset --hard`, `git clean`, `rm -rf`, `npm install`, editing `package.json`, editing `src/contracts.ts`, editing `.kiro/steering`·`.kiro/agents`, editing folders owned by another spec (structure.md)
- Changes to `tasks.md` other than checkboxes (adding or deleting tasks, editing `Verify:` lines), deleting test files, adding `.skip`·`.only`·`@ts-ignore`, reducing the test count — the harness checks this every iteration and has it reverted. Design evaluation feedback tasks (`9.N`) are added by the harness.
- Tests that need network requests
- Asking the human questions, waiting for confirmation

## Saving context
- Read only the files you need. Do not read `node_modules`, `dist` or `logs`.
- Independent research or test writing may be split across subagents. Never let two subagents edit the same file at the same time.
