---
inclusion: always
name: product
description: Still Kiroween v2 product definition. Form (Kiro IDE extension + web demo), ghost checks, possession, spread, characters, exorcism, scope. When a feature decision is unclear, this file decides.
---

# Still Kiroween — product definition (v2, final 2026-11-26)

## In one line
Shows the stale rules in `.kiro` that quietly mislead Kiro agents as ghosts in a Christmas office,
a **Kiro IDE extension** where horror spreads out from each rule's spot the longer it is neglected.
- Tagline: "Your .kiro is haunted. The longer October's rules linger, the scarier Christmas gets."
- Category: Kiroween 2026 Costume Contest

## Project goals (why build it)
1. Let Kiro developers fix stale rules **before** an agent gets something wrong.
2. Build the app itself with a **controlled Kiro agent pipeline** (spec + steering + permission rules + an unattended loop), and prove that control in numbers (`docs/PIPELINE_REPORT.md`).
3. The product and the way it was built tell the same story: "rules steer agents" ↔ "agents were controlled with rules".

## Form
| Surface | Contents | For whom |
|---|---|---|
| Kiro IDE extension (main product) | side panel (scene + agents + ghost list) · editor diagnostics (squiggles, evidence on hover) · Quick Fix "Exorcise" · status bar | Kiro developers |
| Web demo | the same panel as a static web page. Built-in samples + playback of a recorded pipeline run + a "Let it rot" playback button | Judges (URL requirement) |
- Prompts go in Kiro IDE's own chat. The extension has no prompt box.

## Core principles (the higher one wins on conflict)
1. **The screen does not lie.** A rule without evidence is not a ghost. Healthy agents are not corrupted before the final stage. The original evidence text is always visible.
2. **Horror is an alarm.** Scary effects are used only when they mean a real problem has been neglected for a long time.
3. **Deterministic.** Same snapshot + same date = same ghosts, same spread. No `Date.now()` or `Math.random()` in calculation code (effect randomness uses a fixed seed).
4. **No server, API keys or AI calls.** The extension uses local files only; the web demo is static hosting only.

## Ghost checks (only these 5) — "rules that are dead but pretend to be alive"
Changed 2026-11-27: catch only rules whose files are still there but that do not actually work. The grounds are the official Kiro docs (the "Kiro format changes" table in tech.md).
| Code | Ghost kind | Check | Max stage |
|---|---|---|---|
| `dead-path` | possessing | a relative path that steering points to (backtick path, relative link, `#[[file:...]]`) does not exist → the agent is told to follow a file that is not there | scary |
| `legacy-hook` | zombie | `.kiro/hooks/*.kiro.hook` (the pre-1.0 Kiro format) and turned on (`enabled` is not false), not `userTriggered` → Kiro IDE 1.0 asks for migration, and CLI V3 reads only `.kiro/hooks/*.json` (v1) | scary |
| `legacy-agent` | zombie | `toolsSettings` or `allowedTools` is still in `.kiro/agents/*.json`. Kiro CLI 3.6+ upgrades such a profile to V3 automatically on first load but does not delete the old block, and V3 and IDE 1.0 do not read `toolsSettings`. **If a denied command in `toolsSettings` is missing from the `permissions` deny rules, it is "written as denied but actually allowed"** → scary. Otherwise (contents match, or there is no `permissions` yet and it will be upgraded on the next load) → suspicious | depends |
| `zero-match` | wandering | 0 files match the `inclusion: fileMatch` pattern → a rule that never loads | suspicious |
| `broken-hook` | wandering | the script a v1 hook (`.kiro/hooks/*.json`) points to does not exist | suspicious |
- Rule files that are checked: `.kiro/steering/*.md`, `.kiro/hooks/*`, `.kiro/agents/*.json`. Spec task lists are not checked.
- Age alone never makes a ghost. Conflicts in meaning (such as which tool to use) are not caught.
- A turned-off hook (`enabled: false`) does not pretend to be alive, so it is not a ghost.

## Possession
- Agents = `.kiro/agents/*.json|*.md`. If there are none, one default `kiro`.
- Rule → agent: (1) possession when an agent's `resources` `file://` glob matches the rule file. (2) The default agent is possessed by always steering and by fileMatch steering that has a matching file. (3) Always steering also possesses every custom agent — because custom agents inherit steering by default (docs). But if `.kiro/settings/cli.json` has `"chat.disableInheritingDefaultResources": true`, they do not inherit, so only what is listed in resources possesses them. Only when this file is missing, the panel shows "assumes default steering inheritance" in small text. (4) `legacy-agent` possesses that agent itself (that character is the zombie). (5) `legacy-hook` and wandering possess no one.

## Characters (agents)
- Agents defined in `.kiro/agents` are **always** at their desks as characters (a meaningful screen for anyone right after install).
- When `scripts/kiro-loop.sh` is running that agent (`.still-kiroween/runs/*.json`), the character gets up and moves, with a **model badge** (e.g. GPT-5.6 Sol) above its head. As many characters move at once as there are parallel loops.
- Task done → a short happy animation. BLOCKED/stalled → a small ghost attaches to that character.
- Regular Kiro IDE chat sessions are not tracked (there is no public channel for the extension to learn about them).

## Spread (haunting)
- `days` = today − the rule file's last modified date (0 if below 0). `GRACE_DAYS = 7`.
- Speed (spread increase per day): possessing 0.022, zombie 0.017, wandering 0. `spread = days <= 7 ? 0 : min(1, (days − 7) × speed)`.
  - Roughly: possessing reaches the final stage (spread 1) after 52 days of neglect, zombie after 66.
- Stages: wandering is `days <= 7 ? cute : suspicious`. The rest: spread 0 → cute, < 0.3 → suspicious, otherwise scary. Never above the max stage.
- **The spread starts at the prop where the ghost rule sits** (the scroll on the wall, etc.), not at an agent's desk.
- A possessed agent is connected to the rule prop by a thin corrupted thread, and its model badge glitches now and then. Its body does not break.
- Healthy agents are never corrupted while spread < 1.
- Through broken cracks in the corrupted area, a **silhouette** (not any agent, but "the rot" itself) shows. The larger the spread, the more often and clearly it appears, and the closer it comes to the agents.
- **Final stage** (spread = 1): the whole room collapses, and only then do all characters break with a glitch. The list keeps showing "Not directly affected" as text for healthy agents.
- The extension uses the real date. The web demo uses the sample's `scannedAt` + "Let it rot" playback (0 → final stage in 20 seconds).

## Exorcism
- Suggestion per evidence code: dead-path (delete the line + a comment to pick the new path), legacy-hook (a diff with the new file contents moved to v1 JSON + "or the upgrade badge in the Agent Hooks panel"), legacy-agent (a diff that moves denied commands found only in `toolsSettings` to `permissions.rules` deny rules and deletes the `allowedTools`·`toolsSettings` blocks — can be applied automatically. If there is no `permissions` yet, a note: "`/upgrade-agent <name>` or automatic upgrade on the next load; review the generated permissions"), zero-match (suggest deleting the pattern), broken-hook (show the path line).
- Extension: edits the real file through Quick Fix (an action the user clicks). Web demo: the ghost disappears for the session only, and the diff can be copied.
- Exorcism effect: the broken pieces fit back together in reverse, and only that spot returns to Christmas.

## Art style
**Final (2026-11-27): soft 3D clay + Buckshot Roulette-style horror.** Details in design.md. The design agent (spec `clay-skin`) makes the detailed assets, and the human checks them in the gallery at G1.

## Samples / demo repository
1. `haunted-demo` — a fake repository for the demo (5 ghosts: code-style.md dead-path→api-dev, security-review.kiro.hook legacy-hook, tester.json legacy-agent (`npm publish` denied only in toolsSettings → actually allowed)→tester, api-style.md zero-match, lint-on-save.json broken-hook). Shows "Demo" on screen. `scripts/make-demo-repo.sh` also builds it as a real git repository with commit dates set in the past (for filming the extension video).
2. `christmas-ready` — 0 ghosts.
3. `still-kiroween` — this repository itself (dogfooding). Real results only, no tampering.

## Scope
- **Must:** extension (panel, diagnostics, hover, Quick Fix, status bar, runner state watching), scene (characters, spread, silhouette, final stage, exorcism effect), the 5 checks, possession, web demo (3 samples + recorded-run playback + Let it rot), `.vsix` packaging, pipeline report
- **Should:** publish on Open VSX, URL parameters for recording the demo
- **Won't:** a prompt box in the extension, tracking regular Kiro chat, ACP live mode, a terminal version, a time-machine slider, AI calls, sound, multiple rooms, a server
