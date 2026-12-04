---
inclusion: always
name: kiroween-hackathon
description: Kiroween 2026 hackathon constraints and judging criteria. Applies to every conversation.
---

# Kiroween 2026 — always follow

## Deadline and scope
- Submission deadline: 2026-12-04 14:00 PT (Korea: Sat 12/5 07:00). No extensions.
- Solo developer. Before adding a feature, first ask "Can it be shown within the 3-minute demo video?" If it cannot be shown, do not build it.
- Feature freeze at 12/2 (Wed) 07:00 (72 hours before the deadline). After that, only bug fixes, deployment, video, writing and repo cleanup.

## Judging criteria (weights not disclosed; cover all five)
1. Potential Impact  2. Technological Implementation  3. Design  4. Innovation/Idea  5. Presentation

## Submission requirements
- Public GitHub repository + an OSI open source license (visible in the repository's About).
- Never put the `/.kiro` folder at the repository root in .gitignore. The use of specs, hooks and steering must be visible.
- A working app URL, a public YouTube demo video under 3 minutes (no copyrighted music or third-party trademarks), and a write-up on how Kiro was used.

## Recording Kiro usage
- Each time meaningful work is done (writing a spec, a bug caught by a hook, a result changed thanks to steering, MCP use),
  add one line each to `docs/kiro-usage/<branch name>.md`: the date, the Kiro feature used, what improved, and a number.
  (This keeps parallel branches from editing the same file. Merge them into docs/KIRO_USAGE.md right before submission.)
- Note separately where spec-driven development and vibe coding were each used. It becomes material for the submission write-up.

## Tests
- 80% coverage TDD is not required (call `#testing` only when needed).
- Instead, put a property-based test on one piece of core logic (an item the judging write-up mentions).

## Direction (final 2026-11-26, v2): Costume Contest — Still Kiroween
- Product: a **Kiro IDE extension** that shows stale rules in `.kiro` as ghosts, with horror spreading from the rule's spot the longer it is neglected, + a **web demo** of the same panel (the URL for judges).
- The app is built with a controlled Kiro agent pipeline (4 specs in parallel, permission rules, an unattended loop). Record that control in numbers (`npm run report`).
- Art style is final: soft 3D clay + Buckshot Roulette-style horror (design.md). Detailed assets come from the design agent (spec `clay-skin`).
- Static and local only: no features that need a server, API keys, AI calls or money.
- A blog post will be submitted (Bonus Blog Prize). Process records: docs/blog/, docs/kiro-usage/, .still-kiroween/events.jsonl.
- App screen text is in English (the judges are abroad). Docs and commit message bodies may be in Korean.
- Detailed rules: product.md (what), tech.md (how), structure.md (where), design.md (how it looks), autonomy.md (how to work alone).

## Public wording rules (added 2026-11-27)
- Do not name other games or works (e.g. the horror references) anywhere in the README, web demo, extension UI, video subtitles or submission texts. Call the effect "1-bit dithered horror". References in the internal design document (design.md) stay as they are.
- Do not put the original text of other people's repository rules on screen or in writing. Use the public repository survey only as aggregate numbers.
- One-line pitch (English, use as is): "Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting."
