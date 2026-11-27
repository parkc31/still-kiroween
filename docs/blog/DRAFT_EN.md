# Blog draft (English, for dev.to) — Bonus Blog Prize

> 조건: 제3자 플랫폼(dev.to 권장)에 **12/4 14:00 PT 전** 공개, 본문에 "written as part of the Kiroween 2026 hackathon" 문장, URL을 Devpost에 추가.
> 이 초안은 뼈대다. `[[...]]`는 실제 기록으로 채우고, **내 말투로 다시 쓰는 문단을 최소 3개** 넣는다(특히 "시험 기간에 에이전트에게 맡긴 기분", "처음 막혔을 때", "Kiro가 놀라게 한 순간"). 한국어판은 velog에 따로.
> 태그: #kiro #ai #devtools #hackathon

---

# I didn't write the code. I wrote the rules — and Kiro agents built a tool that hunts dead rules

*This post was written as part of the Kiroween 2026 hackathon.*

It was exam season. I had a hackathon to enter, a lab study to prepare, and roughly zero hours to write code. So I tried something I'd been curious about: what if I only wrote the rules, and let AI agents do the building — with enough control that I could leave them alone overnight?

This is what came out of it: **Still Kiroween**, a Kiro IDE extension that finds the rules in your `.kiro/` folder that look alive but no longer work, and shows them as ghosts haunting a cozy Christmas office.

## The problem: rules don't tell you when they die
[[내 말로: 이 문제를 처음 알아챈 순간 — 내 저장소의 훅이 예전 형식이었던 것]]

Kiro reads steering, hooks and agent profiles from `.kiro/`. But nothing warns you when one of them stops working:
- a steering file points at `src/legacy/helpers.ts`, which you deleted weeks ago,
- a hook from before Kiro 1.0 still sits in `.kiro/hooks/`, waiting to be migrated,
- an agent profile written for CLI 2.x is skipped by CLI V3 — along with its `git push` ban.

I sampled 150 public repos that ship a `.kiro/` folder. 82% of those with hooks still had pre-1.0 hook files, and 71% of those with agent profiles had one that CLI V3 skips. [[main study]]

## What I built
[[GIF: cozy → rot spreading → exorcised]]

- Five ghost types, each backed by evidence you can see in the editor.
- Ghosts possess the agents that actually load their rule; a zombie agent is one Kiro never runs.
- Neglect (from real git dates) makes a 1-bit dithered rot spread from the rule's prop. Healthy agents stay safe until the last stage.
- Quick Fix to exorcise. No server, no API keys, no AI calls.

## How I made agents controllable
### 1. Specs where "done" is a command
[[예: 작업 하나와 그 검증 명령을 그대로 인용]]

### 2. Steering that answers questions before they're asked
[[autonomy.md에서 가장 효과 있던 규칙 하나와 이유]]

### 3. One agent per spec, each with a fence
[[permissions.rules 일부 인용 + 막힌 명령 수]]
A lesson I almost missed: headless `kiro-cli` runs default to the V2 harness, which ignores V3 permission rules. Without `--v3`, my fences would have been decoration.

### 4. A harness that doesn't take "done" for an answer
The loop re-runs `npm run verify` whenever an agent checks a task off. [[n]] times it wasn't actually done. [[가장 기억에 남는 사례]]

### 5. Parallel, but boring
Five git worktrees, five loops, one shared contract only I could edit. [[머지 때 있었던 일]]

## The numbers
[[PIPELINE_REPORT 요약 표]]

## When it broke
[[BLOCKED.md 사례 1~2개와 내가 한 일 — 솔직하게]]

## When Kiro surprised me
[[surprise: 줄 2~3개]]

## What I'd tell myself a week ago
[[내 말로 3~5줄]]

## Links
- Web demo: [[ ]]
- Repo (MIT): [[ ]]
- Extension: [[ ]]
- Video: [[ ]]
