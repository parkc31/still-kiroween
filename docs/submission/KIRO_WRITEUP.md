# How I used Kiro (영어, 붙여넣기용)
<!-- 사용법(붙이지 않는다): 공식 규칙의 질문 순서(IDE/CLI/Web/Crew → Custom agents → Agent hooks → Spec-driven → Steering docs → MCP → PBT → Powers) 그대로다. Devpost에 별도 칸이 있으면 이 파일 전문을, 없으면 About 본문 끝에 붙인다. 숫자 출처와 확인 시각은 WRITING_STATUS.md. -->

## The short version
I had finals during the hackathon, so I ran Kiro as a team I managed between study sessions. I wrote the rules (steering), the work orders (specs) and each worker's permissions (custom agents), with help from Claude outside Kiro while preparing that setup. Kiro CLI agents built the project unattended. I checked in, made the decisions they stopped for, and went back to studying. Kiro IDE is where I installed the extension, tested it and directed the visual work. A Kiro IDE session also made the demo video. Every number below can be rebuilt from files in the repository.

## Kiro IDE, CLI, Web and Crew
- **Kiro CLI handled volume.** `scripts/kiro-loop.sh` starts one fresh `kiro-cli chat --v3 --no-interactive` session per task. It is scriptable, every task gets a clean context, permissions are enforced, and nobody has to watch. Five loops ran in parallel git worktrees.
- **Kiro IDE handled judgment.** The product is an IDE extension, so the IDE is where it had to work. Installing the `.vsix` in Kiro IDE found a bug that 352 passing tests had missed, and the IDE's `exthost.log` gave the cause in one read. I also drove the final visual work there, one step at a time, with a prompt that carried fixed numbers and a finish line.
- **Kiro IDE also made the demo video.** One Kiro IDE chat session (vibe mode, Auto model) wrote the recording and editing scripts. It drove Kiro IDE through the demo with scripted clicks while ffmpeg recorded the screen, captured the web demo with Playwright, rendered the captions as overlays, and cut the final video with ffmpeg.
- **The difference that mattered.** The CLI can be left alone and gives you logs. The IDE gives you the real screen. I needed both: the CLI to build while I studied, the IDE to see whether the result was right.
- **Kiro Web and Crew: not used.** I wanted every run, permission decision and log on my machine and in the repo, so each number here can be reproduced from files.

## Custom agents
- **What I built.** Five builder agents, one per spec (`scanner-dev`, `scene-dev`, `panel-dev`, `extension-dev`, `design-dev`), plus a read-only `reviewer`. I ran them in Kiro CLI, from the loop and from Kiro IDE's terminal.
- **What each one gets.** A model chosen by cost: GPT-5.6 Sol (4.4x credits) only for the art, GPT-5.6 Terra (2.2x) for the scanner, scene and panel, GPT-5.6 Luna for the extension. Writable folders that do not overlap with the other agents'. `permissions.rules` that deny `git push`, `git reset`, `rm -rf`, `npm install`, `npm ci`, and writes to `src/contracts.ts` and `.kiro/steering/`.
- **How it affected the build.** Because the folders did not overlap, five agents could work at once. Code merge conflicts: 0. The only conflicts were in one append-only decision log (3 times). Deny beats allow across scopes, so running with `--trust-all-tools` could not override the deny rules. On the afternoon of Dec 3, six scoped jobs ran in separate worktrees with 0 conflicts.
- **Number.** 69 fresh sessions: GPT-5.6 Terra 44, Sol 14, Luna 10, and 1 rehearsal session on Claude Sonnet 4.5 (free plan, Nov 27, before the hackathon credits arrived).

## Agent hooks
- **What I automated.** One Kiro 1.0 hook file, `.kiro/hooks/still-kiroween.json`, read by both IDE and CLI:
  - `PostFileSave` on any `.kiro/` rule re-scans this repository, so the project checks its own rules for ghosts.
  - `Stop` logs the end of every agent session.
  - `PostToolUse` on `write` logs every file write.
- **How it helped.** The `Stop` and write logs feed `npm run report` and the scope check, which compares each agent's writes with its folders. All three hooks are command actions, so they cost no credits.
- **What they taught me.** My first two hooks were in the pre-1.0 `.kiro.hook` format, which Kiro IDE 1.0 asks you to migrate. I moved them to the v1 file. That became the `legacy-hook` check.
- **Number.** 1,457 firings logged by Dec 4: 1,167 write audits, 279 session ends, 11 self-scans.

## Spec-driven development
- **How I structured the specs.** Five specs, written with Claude's help in Kiro's requirements, design and tasks format. Requirements use EARS. Every task names the requirements it covers and ends with a verification command, for example `npx vitest run tests/scanner/properties.test.ts`. Each spec owns its own folders, and the specs share one typed contract (`src/contracts.ts`) that only I may edit.
- **How it improved the process.** "Done" meant that a command passed, not that the agent said so. The loop could check that by itself, so it could run while I studied.
- **Compared with vibe coding.** I used both, on purpose. Specs ran the unattended build: 60 of 61 tasks. Guided prompts ran the visual work in the last two days, because "does this look right" cannot be written as a verification command. The guided work was faster to start and needed me watching. Specs took longer to write and ran overnight. Design was the part where guided work took longest: the characters changed three times, and that work used about 2,000 credits in roughly one day.
- **A lesson about specs.** One task was checked off because its data file existed and its parser had a test, but nothing imported the file. A verification command that checks part of a feature gets you that part.

## Steering docs
- **How I set them up.** Seven files are always included: product, tech, structure, autonomy, hackathon, security and coding-style. `design.md` and two TypeScript files load only for matching files (`fileMatch`). Eight starter files are manual.
- **The strategy that made the biggest difference.** The autonomy file decides for the agent. It says: when unclear, pick the simplest option that is easiest to undo and log one line in `docs/decisions-auto.md`. If the same fix fails three times, write `BLOCKED.md` and stop. Never weaken a test. Agents did not wait for me on small choices, I could audit every choice later, and they stopped on the big ones. Agents logged 23 decisions this way.
- **Also useful.** `structure.md` gives each spec its folders, and the guided sessions read `design.md` directly, so I stopped repeating style rules in prompts.
- **A finding.** Two starter steering files from the ECC starter config contradicted this project (PR and push steps, a React example). Still Kiroween does not detect conflicts like this by design, so I found them by reading, and set them to manual inclusion.

## MCP
- **What I used.** Playwright MCP, configured in `.kiro/settings/mcp.json`.
- **What it enabled.** The scene is a canvas, so its pixels are not in the DOM or the code. With Playwright MCP, an agent could open the page, take a screenshot and judge what was actually drawn.
  - The read-only `reviewer` agent opened the design gallery, took screenshots and scored them against a four-criterion rubric (`docs/reviews/design-eval-*`). It named concrete flaws each round.
  - The reviewer graded the gallery, which turned out to be drawn by different code than the demo. In the guided sessions I pointed Playwright MCP at the real demo on the local dev server, and the agent had to screenshot four rot levels before it reported.
- **Number.** 6 reviewer rounds, 0 passed. The fix for that mistake was pointing the same tool at the real screen.

## Property-based testing
- **Requirements I covered.** fast-check properties pin the scanner's requirements 1.4, 4.5 and 5.2:
  - the same snapshot gives the same ghosts
  - rot never goes backwards as days pass, and stays between 0 and 1
  - a stage never exceeds its cap
  - adding a matching file removes a `zero-match` ghost
  - scanning never changes its input

  Other properties cover the scene layout (1 to 10 agents and 0 to 8 ghosts always fit and never overlap), the rot field, the panel state reducer and the extension's diagnostics. Six test files use fast-check, each property with the default 100 runs.
- **Did it catch what unit tests missed?** Not that my logs show. No property failure is recorded during the build. They mattered as guarantees I could rely on: the determinism property is why the extension, the web demo and the 146-repo field study all produce the same ghosts from the same snapshot.
- **Number.** 433 tests in total (unit and property-based), 81 test files.

## Kiro powers
- **What I built.** A Kiro power in `power/` that packages the five checks with repair guides and the ten old-to-v1 hook trigger mappings, so any Kiro agent can check for dead rules without the extension.
- **Third-party tooling.** I did not install a third-party power. I used three skills copied from Anthropic's public skills repository (frontend-design, webapp-testing, algorithmic-art; source and license in `.kiro/skills/THIRD_PARTY.md`), the ECC starter config for `.kiro/` (disclosed in the README), and Playwright MCP.

## The harness: trust, but verify
- When an agent checks a task off, the loop re-runs `npm run verify` itself. If it fails, the next session gets the failure output and must fix it first.
- Before a new task starts, a pre-flight check makes sure the build isn't already broken.
- After each run, the loop checks that the task list and tests were not edited to pass, and compares changed files with the agent's folders.
- Two runs in a row without progress stop the loop and write `BLOCKED.md`.

**What it caught:**
- 58 "done" claims re-checked, 0 false.
- 1 broken build caught by the pre-flight check.
- 5 stalls stopped automatically. Two of those were rate-limit errors from running five sessions on one account.

**Where the guards were wrong:**
- The integrity check fired once. A sample file contained the words `.skip` and `@ts-ignore`, which come from our own rules.
- Six scope flags: five were tool output (Kiro's upgrade backups, the reviewer's screenshots), and one was a regenerated sample file.

## When Kiro surprised me
- **Kiro's upgrade path made my product's main finding.** During a rehearsal on Nov 27, Kiro CLI 3.6.2 upgraded eight old agent profiles to V3 and kept their old `toolsSettings` blocks. On Nov 28 I measured it on a test profile: the upgrade wrote a `git push*` deny and a full `shell` allow, kept the old block, and saved a `.bak`. A ban added to the old block afterwards does nothing in Kiro IDE or CLI V3 until the upgrade runs again, and the upgrade stops refreshing a profile automatically once its generated rules are edited by hand. That became the `legacy-agent` check.
- **A flag I almost missed.** Kiro's docs say a headless run that doesn't name a harness uses V2, which ignores V3 `permissions.rules`. I found this before the first real run and added `--v3` to the loop.
- **Green tests, dead extension.** All 352 tests passed, but the extension would not activate in Kiro IDE. `package.json` said `"type": "module"`, but the bundle was CommonJS. The same install showed that Quick Fix was still wired to a placeholder.
- **Stops that were right.** Two agents stopped instead of lowering a bar. One had a timing test failing while my machine was busy cloning repos. The other had a new browser test failing because of a real bug: each real click on a ghost was undone in the same click.
- **No image models.** All 24 models in my Kiro model list were text models, so the art came from outside Kiro.
- **Small ones.** `rg` was missing in one workspace, and the agent switched to `grep` and logged it. Two background `kiro-cli` runs died when the tool call that started them ended, and nothing was logged for 20 minutes; `--resume` revived both. A very large tool output stopped two agents with `write ERANGE`. After I told them to write big output to a file and read its tail, it did not happen again.

## Numbers
| Metric | Value |
|---|---|
| Spec tasks done by agents | 60 / 61 |
| Fresh Kiro CLI sessions | 69 (GPT-5.6 Terra 44 · Sol 14 · Luna 10 · Claude Sonnet 4.5 1) |
| Human interventions logged during the unattended run | 2 |
| "Done" claims re-checked by the harness | 58, 0 false |
| Broken builds caught before a new task | 1 |
| Stalls stopped automatically | 5 |
| Integrity alarms | 1 (false alarm) |
| Scope flags | 6 (5 tool output, 1 regenerated sample) |
| Design reviewer rounds | 6, 0 passed |
| Hook firings | 1,457 (by Dec 4) |
| Tests (unit and property-based) | 433 |
| Agent commits / other commits | 61 / 50 |
| Recorded run span | 111.8 h |
| Kiro credits | 3,467 in local Kiro session logs (Nov 27 – Dec 4, 191 IDE and CLI sessions), 2,482 of them on Dec 3, most of it scene and design work. A lower bound; I did not read the account page. |

Sources: `docs/PIPELINE_REPORT.md`, `.still-kiroween/events.jsonl`, `.still-kiroween/hooks.jsonl`, `docs/kiro-usage/*.md`, `BLOCKED.md`.
