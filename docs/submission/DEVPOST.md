# Devpost 제출 글 (영어, 붙여넣기용)
> 사용법: "양식 칸"은 Devpost의 각 칸에, "About the project"는 본문 칸에 붙인다. 이 안내 줄(한국어)은 붙이지 않는다.
> `[[...]]`는 제출 전에 채운다. 숫자 출처와 확인 시각은 `WRITING_STATUS.md`. 표가 Devpost 미리보기에서 깨지면 목록으로 바꾼다.

## 양식 칸
- **Project name:** Still Kiroween
- **Elevator pitch:** Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting.
- **Built with:** kiro, kiro-cli, typescript, vite, esbuild, canvas, vscode-extension-api, vitest, fast-check, playwright, playwright-mcp, github-pages
- **Try it out:** https://parkc31.github.io/still-kiroween/ · https://github.com/parkc31/still-kiroween · https://github.com/parkc31/still-kiroween/releases/latest
- **Video:** https://youtu.be/4WKPetjhF8s
- **Category:** Costume Contest · Bonus: Best Student Project, Bonus Blog ([[dev.to URL]]), Social Blitz ([[post URL]])

---

## About the project (본문)

## Inspiration
Every Kiro session starts by reading `.kiro/`. When a rule in there stops working, nothing tells you. The file stays, looks fine, and keeps steering your agents.

I found two of these in my own setup. My first hooks were in the pre-1.0 `.kiro.hook` format, which Kiro IDE 1.0 asks you to migrate. And when Kiro CLI 3.6.2 upgraded an old agent profile to V3, it kept the old `toolsSettings` block next to the new `permissions`. Kiro IDE 1.0 and CLI V3 enforce only `permissions`. A ban added to the old block later is copied into `permissions` only when the upgrade runs again, and no longer automatically once someone has hand-edited the generated rules. Until then, the file says "denied", and Kiro allows the command.

To see whether this was just me, I took a random sample of 150 from the 1,292 public GitHub repos that code search finds with a `.kiro/` folder, and scanned the 146 I could clone. **101 of them (69%) had at least one rule that looks alive but no longer works.** In 52%, a steering file points at a path that no longer exists. In 27%, a pre-1.0 hook is still waiting to be migrated.

Still Kiroween is for anyone who keeps a `.kiro/` folder across Kiro upgrades: teams that started before Kiro 1.0, people who copied a starter config, and anyone who lets agents run unattended on rules nobody rereads.

## What it does
Still Kiroween is a **Kiro IDE extension**, with a web demo of the same panel for anyone without Kiro. It reads `.kiro/steering`, `.kiro/hooks` and `.kiro/agents` and reports five kinds of dead rule:

| Ghost | What is dead |
|---|---|
| `dead-path` | A steering file points at a relative path that does not exist |
| `legacy-hook` | An enabled pre-1.0 `.kiro.hook` still needs migrating to the v1 format |
| `legacy-agent` | An agent profile keeps `toolsSettings` or `allowedTools`, which Kiro IDE 1.0 and CLI V3 don't read; a ban that exists only there is not enforced |
| `zero-match` | A `fileMatch` steering pattern matches no file, so the rule never loads |
| `broken-hook` | A v1 hook calls a script that is not there |

A finding looks like this:

```md
<!-- .kiro/steering/code-style.md -->
Shared helpers live in `src/legacy/helpers.ts`.   ← this file was deleted
```

A linter passes this file, and Kiro loads it on every run. Still Kiroween underlines the line, explains it on hover (`Referenced path src/legacy/helpers.ts does not exist.`), lists the agents that load it, and offers a Quick Fix.

- **In the editor.** Squiggles and hover evidence on the exact line, a status bar item, and a Quick Fix called **Exorcise**. It applies the edit when that is safe (moving a ban into `permissions`, removing a dead pattern). Otherwise it opens the proposed change as a diff, for example the migrated v1 hook JSON.
- **In the panel, an office.** Your `.kiro/agents` are elf characters at their desks, each wearing a badge with its model. Every dead rule hangs on the wall as a prop: a scroll for steering, an alarm clock for a hook, an ID card for an agent profile.
- **Possession.** A ghost haunts only the agents that load its rule. This is computed from Kiro's documented loading rules (`resources` globs, default steering inheritance, `fileMatch`).
- **Rot over time.** After a 7-day grace period, rot spreads from the rule's prop. Its size comes from the file's last git commit and today's date. The cozy clay room drains into a four-tone dither. When the rot reaches a possessed agent, its eyes glow red and its badge breaks up. A faceless silhouette drifts out of the rot toward it. Healthy agents keep their color until the last stage, when the whole room falls and every character glitches. The panel's agent list still marks them "Not directly affected".
- **Exorcism.** After a fix, the rot around that prop clears and the corner turns back into Christmas.
- **Your runs.** While `scripts/kiro-loop.sh` runs an agent, its character switches to a working pose and celebrates when a task is done.

**Why horror, for the Costume Contest.** The horror has a job. The room gets darker only when a real rule has been ignored for weeks, so the scare is an alarm. Rot starts at the rule and never at a healthy agent, so the screen never blames the wrong one. What the scene shows is also given as text: an `aria-live` status line, a label on every ghost, the evidence for each one, and keyboard control (↑/↓ moves between ghosts, Enter selects, E exorcises). `prefers-reduced-motion` turns off the glitch, flicker and shake.

Nothing leaves your machine. There is no server, no API key and no AI call. The same snapshot on the same date always gives the same ghosts.

## How we built it
**The product.** One pure `scan()` function, written in TypeScript with two runtime dependencies (`yaml`, `picomatch`), runs in the extension, in the web demo and in the field study. The scene is Canvas 2D drawn over AI-generated clay art. The rot is a Bayer 4×4 dither, cached and recomputed 12 times a second, and all animation randomness is seeded. The web demo and the extension's webview load the same Vite bundle.

**The pipeline.** The hackathon overlapped with my finals (six courses), so I could not write the code myself. I wrote the rules in `.kiro/`, with help from Claude for the setup, and Kiro agents wrote the code while I studied:
- Five specs, each task ending in a verification command.
- One custom agent per spec, with its own model (GPT-5.6 Terra, Luna or Sol), its own writable folders and deny rules.
- An unattended loop that starts a fresh `kiro-cli --v3` session for each task and re-runs `npm run verify` itself instead of trusting the agent.

Five loops ran in parallel git worktrees. Between study sessions I checked in, made the decisions the agents had stopped for, and went back to studying. **Agents completed 60 of 61 spec tasks in 69 sessions. The harness re-checked 58 "done" claims and found 0 false. Code merge conflicts: 0.** The Kiro write-up below goes through each Kiro feature.

**The art** was generated with OpenAI's GPT image generation during the submission period. I checked every image for size, transparency and consistency. Code draws the rot, the eyes, the silhouette, the labels and all motion on top.

**The demo video** was made in Kiro too. One Kiro IDE session wrote the recording and editing scripts. It drove Kiro IDE through the demo with scripted clicks while ffmpeg recorded the screen, captured the web demo with Playwright, rendered the captions, and cut the final video with ffmpeg.

## Challenges we ran into
- **My own config was haunted.** Two of the five checks come from my setup: my pre-1.0 hooks, and eight agent profiles that Kiro CLI upgraded to V3 during a rehearsal while keeping their old blocks. A third trap was in the docs. A headless `kiro-cli` run that doesn't name a harness uses V2, which ignores V3 permission rules. I found this before the first real run and added `--v3` to the loop.
- **Green tests, dead extension.** All 352 tests passed, but the extension would not activate in Kiro IDE. The cause was a `"type": "module"` package with a CommonJS bundle, and the IDE's `exthost.log` showed it in one read. The same install showed that Quick Fix was still wired to a placeholder.
- **Design was the hardest part.** Specs kept the code under control, but no test can say whether a room looks cozy. The characters changed three times: people drawn in code, people in generated images, AI model mascots, and finally Christmas elves. A separate reviewer agent rejected the code-drawn version six times. When I opened the live demo myself, the real problem was elsewhere: the gallery it graded was drawn by different code than the demo, and a fixed width left a third of the frame empty. Design used about 2,000 of my 4,000 hackathon credits in roughly one day, the biggest bottleneck of the project.
- **False ghosts in my own repo.** An early self-scan reported 34 dead-path lines, all false (backticked `console.log` and similar). I fixed the detector and added tests before running the field study.

The blog post covers the rest of the failures and what caused them.

## Accomplishments that we're proud of
- A field study on public data: 69% of 146 repos had a dead rule. The study is reproducible with `scripts/field-study.sh`, and only aggregates are published.
- A working extension built almost entirely by agents, with logs that show exactly where a human stepped in.
- Guard rails that caught real problems: a broken build before the next task, and 5 stalls stopped automatically. They also made mistakes, which I report too: 1 false integrity alarm, and 6 scope flags, of which 5 were tool output and 1 was a regenerated sample file.
- It scans itself. On Dec 3 its self-scan found 9 ghosts in this repo: 8 starter agent profiles with old `allowedTools` blocks, and 1 pre-1.0 hook. The 8 profiles were exorcised; the web demo's **This repository (dogfood)** tab shows the hook that is left.

## What we learned
- Controlling agents is mostly about making "done" checkable: a command per task, owned folders, deny rules, and a harness that does not take the agent's word.
- A stop is information. One agent stopped and wrote `BLOCKED.md` instead of weakening a failing browser test. The failure turned out to be a real bug: every real click on a ghost was cleared in the same click.
- Passing tests do not mean it works where people use it. Install it in the real IDE.
- Lock the design before the build. Next time I will settle the characters and the look first, and only then hand the work to agents.
- Kiro's own upgrade path sets the trap. The upgrade is correct when it runs, but the old block it leaves behind invites edits that stay unenforced until the next upgrade, with no automatic fix once the generated rules have been hand-edited.

**Limits.** The sample is random within what GitHub code search returns, and code search does not index every repo. None of the 146 repos had the exact unenforced-ban case yet; 18 still carry the old blocks it starts from. Possession is computed from the documented loading rules, not by watching a live session. The design reviewer never gave a passing score, so the final look is my decision.

## What's next for Still Kiroween
- Publish on Open VSX, and publish the Kiro power in `power/` so agents can check for dead rules without the extension.
- Add checks as Kiro changes, each as a small rule backed by tests.
