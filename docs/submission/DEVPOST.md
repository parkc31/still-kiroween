# Devpost 제출 글 초안 (영어)

> 사용법: Devpost 프로젝트 페이지에 절 이름 그대로 붙인다. `[[...]]`는 `npm run report`(docs/PIPELINE_REPORT.md)와 `docs/field-study/RESULTS.md`의 실제 숫자로 바꾼다. 확인 못 한 숫자는 지우고, 절대 추정치로 채우지 않는다.
> 금지: 공포 연출의 참고 게임 이름, 다른 사람 저장소의 규칙 원문, 실제로 안 된 기능.
> legacy-hook 문구("needs migrating before Kiro 1.0 runs it again")는 Discord 답(`DISCORD.md`)에 맞춰 최종 확정한다.

---

## Project name
Still Kiroween

## Tagline (한 줄, 200자 이내)
Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting.

## Inspiration
Halloween is over, but the `.kiro` folder I wrote in October is still there — and my agents still obey it.
While preparing this project I noticed something unsettling: files in `.kiro/` don't tell you when they stop working. A steering file keeps pointing at a path that was deleted. A hook written before Kiro 1.0 sits in `.kiro/hooks/` looking perfectly healthy, but it needs migrating before Kiro 1.0 runs it again. And when Kiro CLI upgrades an old agent profile to V3, it keeps the old `toolsSettings` block in the file — a block Kiro no longer reads. Add a ban there later and the file says "denied" while the command runs anyway.

So I sampled public GitHub repos that ship a `.kiro/` folder. Among 150 random repos, **82% of the ones with hooks still had pre-1.0 `.kiro.hook` files**, and **71% of the ones with agent profiles still carried pre-V3 `allowedTools`/`toolsSettings` fields**. [[main study: X% of N repos had at least one ghost — docs/field-study/RESULTS.md]]

Rules that look alive but aren't are exactly what a ghost is. So I built a haunted office for them.

## What it does
Still Kiroween is a **Kiro IDE extension** (plus a web demo of the same panel for anyone without Kiro).

- It scans `.kiro/` and finds five kinds of ghosts — rules that look alive but no longer work:
  - **dead-path**: steering that points at files that no longer exist
  - **legacy-hook**: pre-1.0 hooks that Kiro 1.0 asks you to migrate
  - **legacy-agent**: agent profiles whose old `toolsSettings` say a command is denied while the rules Kiro actually reads allow it
  - **zero-match**: `fileMatch` steering whose pattern matches no file, so it never loads
  - **broken-hook**: hooks that call a script that isn't there
- Each ghost appears in a cozy, claymation-style Christmas office. Your `.kiro/agents` are the characters at their desks.
- A ghost **possesses** the agents that actually load its rule. A zombie agent is one whose written rules are not the rules it runs with.
- The longer a rule is neglected (from its real git history), the further a 1-bit dithered rot spreads from its prop on the wall. Healthy agents stay protected until the very last stage, when a silhouette steps through the cracks.
- Every ghost shows the evidence in the editor (diagnostics, hover) and can be **exorcised**. A Quick Fix edits the file, or shows the migration (the v1 hook JSON) when an automatic edit would be unsafe. Christmas comes back, piece by piece.
- When my agent pipeline is running, the characters get up and work, wearing badges of the model they run on.

Nothing leaves your machine: no server, no API keys, no AI calls. It is static analysis of your own files.

## How we built it
I didn't write the application code. I designed the rules, and **Kiro agents built it**.

- **Specs**: 5 specs (scanner, scene engine, panel + web demo, IDE extension, clay art) with EARS requirements, a design doc, and tasks that each end in a verification command.
- **Steering**: product, tech, structure, design and autonomy rules, so agents decide without asking a human.
- **Custom agents**: one per spec, each with its own model and `permissions.rules`. Deny rules block `git push`, `rm -rf`, installs and edits to the shared contract; each agent's allowed folders are checked after every run.
- **Unattended loop** (`scripts/kiro-loop.sh`): one task = one fresh `kiro-cli` session. 5 specs ran in parallel git worktrees.
- **Trust, but verify**: when an agent checks a task off, the harness re-runs `npm run verify` itself. If it fails, the next session gets the failure output and must fix it first. Writes outside an agent's folders are flagged after every run.
- **Hooks**: a Kiro 1.0 hook file shared by IDE and CLI re-scans the repo whenever a rule is saved, so the project haunts itself.
- **Property-based tests** (fast-check) pin the engine's guarantees: deterministic scans, rot that never goes backwards, stages that never exceed their cap.
- **MCP**: a read-only reviewer agent uses Playwright MCP to screenshot and review the panel.

The numbers, generated from the run logs (`docs/PIPELINE_REPORT.md`):

| | |
|---|---|
| Spec tasks completed by agents | [[x / y]] |
| Human interventions | [[n]] |
| Commands blocked by agent permissions | [[n]] |
| False "done" claims caught by the harness | [[n]] |
| Fresh Kiro sessions | [[n]] |
| Kiro credits used | [[n]] |

## Challenges we ran into
- **My own config was haunted.** Headless `kiro-cli` runs default to the V2 harness, which would have ignored every V3 permission rule I wrote. My own IDE hooks were in the pre-1.0 format. And on the first real run, Kiro CLI silently rewrote eight old agent profiles to V3 — the agent then committed those changes along with its task, and my harness flagged it as an out-of-scope write. All three became test cases.
- **Agents say "done" too early.** Self-reported completion wasn't enough, so the harness verifies every checked task. [[example of a caught false completion]]
- **Making horror readable.** Rot spreads from the rule's prop, not from the agents, so the screen never blames a healthy agent. Only the final stage breaks everything.
- [[one real blocker from BLOCKED.md and how it was resolved]]

## Accomplishments that we're proud of
- A tool built almost entirely by agents, with the numbers to show how much a human had to step in.
- It found real ghosts in its own repository (self-scan).
- [[field study headline]]

## What we learned
- Controlling agents is mostly about making "done" checkable: verification commands per task, owned folders, deny rules, and a harness that doesn't take the agent's word for it.
- [[Kiro surprised me when… — from docs/kiro-usage `surprise:` lines]]

## What's next for Still Kiroween
- Publish on Open VSX and as a Kiro power, so agents can spot stale rules even without the extension.
- More ghosts as Kiro evolves (resource limits, unused skills), contributed as small, test-backed rules.

## Built with
kiro, kiro-cli, typescript, vite, canvas, vscode-extension-api, vitest, fast-check, playwright, github-actions, github-pages

## Links
- Web demo: [[https://<id>.github.io/still-kiroween/]]
- Extension (.vsix): [[GitHub Release link]]
- Repository: [[https://github.com/<id>/still-kiroween]] (MIT, `/.kiro` at the root)
- Video: [[YouTube]]
- Blog: [[dev.to link]]
