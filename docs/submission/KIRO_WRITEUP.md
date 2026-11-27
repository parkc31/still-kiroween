# How I used Kiro — 제출용 Kiro 활용 글 (영어)

> 규칙이 "심사위원이 기대한다"고 적은 항목(IDE·CLI·Web·Crew 차이, custom agents, hooks, spec vs vibe, steering, MCP, PBT, powers) 순서 그대로다.
> `[[...]]`는 실제 기록으로 채운다: `docs/PIPELINE_REPORT.md`, `docs/kiro-usage/*.md`(특히 `surprise:` 줄), `BLOCKED.md`, `.still-kiroween/events.jsonl`.
> Devpost에 "How did you use Kiro?" 칸이 따로 있으면 여기 전문을, 없으면 README의 "Built with Kiro" 절에 넣는다.

---

## The short version
I treated Kiro as a team I had to manage, not a chat box. I wrote the rules (steering), the work orders (specs) and each worker's permissions (custom agents). Then I let Kiro CLI agents build the project unattended while I studied for exams, and I stepped in only at checkpoints. Every number below comes from the run logs in the repo.

## Kiro IDE vs CLI (and why not Web or Crew)
- **Kiro IDE** is where the product lives: the extension adds a webview panel, diagnostics, hover and Quick Fixes to Kiro's own editor. I also used the IDE to review specs and to watch the first tasks run.
- **Kiro CLI (V3, headless)** did the building. `scripts/kiro-loop.sh` starts one fresh `kiro-cli chat --v3 --no-interactive` session per task, so every task starts with a clean context, and five loops ran in parallel git worktrees.
- **Why not Kiro Web or Crew:** [[honest one-liner, e.g. "I wanted every run, permission decision and log to stay on my machine and in the repo so the report is reproducible; Crew's always-on model would be my next step."]]

## Spec-driven development vs vibe coding
- 5 specs, each split into requirements (EARS), design and tasks. Every task ends with a **verification command**, so "done" means "this command passes", not "the agent said so".
- The specs own disjoint folders and share one typed contract (`src/contracts.ts`) that only I may edit. That is what made five agents in parallel possible without merge chaos.
- Vibe coding would have been faster for the first hour and impossible to leave alone overnight. [[one concrete moment that shows the difference]]

## Steering
- Always-included: product, tech, structure, autonomy (how to work without a human). `design.md` loads only for UI files (`fileMatch`).
- The autonomy rules tell agents what to do when stuck (write `BLOCKED.md` after 3 failed attempts and stop), what they may decide alone (logged in `docs/decisions-auto.md`), and what they may never touch.
- The product itself is about steering going stale, so the repo dogfoods it: a hook re-scans our own `.kiro/` whenever a rule changes. [[what the self-scan found]]

## Custom agents
- One agent per spec (`scanner-dev`, `scene-dev`, `panel-dev`, `extension-dev`, `design-dev`) plus a read-only `reviewer`.
- Each has its own **model** (e.g. [[GPT-5.6 Terra for engines, Luna for the extension, Sol for the art]]), its own `resources`, and its own `permissions.rules`: writes allowed only in its folders, and deny rules for `git push`, `git reset`, `rm -rf`, installs, the shared contract and the steering itself.
- I checked the docs and found headless runs default to the V2 harness, which ignores V3 permission rules — so the loop always passes `--v3`. Deny beats allow across scopes, so `--trust-all-tools` can't override them. [[n]] commands were blocked during the run.

## Agent hooks
- One Kiro 1.0 hook file (`.kiro/hooks/still-kiroween.json`) works in both IDE and CLI: re-scan on rule save (`PostFileSave`), log each session end (`Stop`), audit writes (`PostToolUse`). All are command actions, so they cost no credits. Fired [[n]] times.
- My own first hooks were in the pre-1.0 `.kiro.hook` format. That discovery became one of the product's five ghost types.
- On the first real run, Kiro CLI 3.6.2 silently upgraded eight old agent profiles to V3 — and kept their old `toolsSettings` blocks, which it no longer reads. That became the `legacy-agent` ghost.

## MCP
- The `reviewer` agent uses **Playwright MCP** to open the web demo, take screenshots at each rot stage and write a review to `docs/reviews/`. [[what it caught]]

## Property-based testing
- fast-check properties pin what the scanner promises: the same snapshot gives the same ghosts; rot never goes backwards as days pass; a stage never exceeds its cap; adding a matching file removes a zero-match ghost; scanning never mutates its input. [[n]] tests in total.

## Kiro powers
- The ghost rules also ship as a Kiro power (`power/`), so anyone's agent can check for stale rules on demand, even without the extension.

## The harness: trust, but verify
- When an agent checks a task off, the loop re-runs `npm run verify` itself. If it fails, the next session gets the failure and must fix it before starting anything new. **[[n]] false "done" claims were caught; [[n]] were fixed by the agent itself.**
- After every run, changed files are compared with the agent's allowed folders. [[n]] out-of-scope writes.
- Two runs without progress stop the loop and write `BLOCKED.md` instead of burning credits.

## When Kiro surprised me
[[2–3 real moments from docs/kiro-usage `surprise:` lines]]

## Numbers
[[paste the Summary table from docs/PIPELINE_REPORT.md]]
