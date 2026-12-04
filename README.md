<div align="center">

<img src="docs/readme/logo.png" alt="Still Kiroween logo: the Kiro ghost with dithered rot creeping in from the top-right corner, reaching its right eye, which glows red." width="180">

# Still Kiroween

**Linters check if your Kiro rules are valid.<br>Still Kiroween checks if they're still alive, and which agent they're haunting.**

[![Live demo](https://img.shields.io/badge/▶_Live_demo-open_in_browser-2ea44f?style=for-the-badge)](https://parkc31.github.io/still-kiroween/)
[![Demo video](https://img.shields.io/badge/▶_Demo_video-2_min-c4302b?style=for-the-badge)](https://youtu.be/4WKPetjhF8s)
[![Install](https://img.shields.io/badge/Kiro_IDE-install_.vsix-6f42c1?style=for-the-badge)](#install-the-extension)
[![Pipeline report](https://img.shields.io/badge/How_it_was_built-pipeline_report-d4a017?style=for-the-badge)](docs/PIPELINE_REPORT.md)
[![Blog](https://img.shields.io/badge/Build_story-blog-0a0a0a?style=for-the-badge)](https://dev.to/chan_park/still-kiroween-my-hackathon-ran-into-finals-week-so-kiro-agents-worked-while-i-studied-3eb5)

![License MIT](https://img.shields.io/badge/license-MIT-blue)
![Kiroween 2026](https://img.shields.io/badge/Kiroween_2026-Costume_Contest-orange)
![No AI calls](https://img.shields.io/badge/AI_calls-none-lightgrey)
![No server](https://img.shields.io/badge/server-none-lightgrey)

<br>

<img src="docs/readme/demo.gif" alt="The Still Kiroween office: rot spreads from the dead rules on the wall, the room falls into a four-tone dither and the possessed elves' eyes glow red. After an exorcism, Christmas comes back." width="720">

<sub>Neglect sped up, then three ghosts exorcised. Watch the full <a href="https://youtu.be/4WKPetjhF8s">2-minute demo</a>.</sub>

</div>

---

**Your `.kiro` folder is haunted.** Some of its rules still sit in the repo, look fine, and no longer do anything. Your agents may still be steered by them, or trusting a ban that is not enforced.

Still Kiroween is a **Kiro IDE extension** that finds those dead rules, shows them as ghosts in a small Christmas office, and shows which agents they haunt. The longer a rule is neglected, the further the rot spreads from its spot on the wall. A Quick Fix exorcises each ghost.

> **101 of 146 public repos (69%) with a `.kiro/` folder contain at least one rule that looks alive but isn't.**
> Aggregates and method: [`docs/field-study/RESULTS.md`](docs/field-study/RESULTS.md). No single repo is named.

## Try it

**No install:** open the **[live demo](https://parkc31.github.io/still-kiroween/)**, pick **Haunted demo**, press **Let it rot**, then click a ghost to read its evidence.

<a id="install-the-extension"></a>
**In Kiro IDE:**

1. Download `still-kiroween-<version>.vsix` from the [latest GitHub Release](https://github.com/parkc31/still-kiroween/releases/latest).
2. **Extensions → … → Install from VSIX…** and pick the file.
3. Open any folder that contains `.kiro/`. The ghost icon appears in the activity bar.
4. To see all five ghosts from the video, run `git clone https://github.com/parkc31/still-kiroween && cd still-kiroween && npm run demo-repo`, then open the new `../still-kiroween-demo` folder in Kiro IDE. This needs git and bash.

**Zero config.** It reads local files only. No server, no API key, no AI call, nothing leaves your machine. The same snapshot on the same day always produces the same ghosts.

## What a finding looks like

Take a steering file that mentions a helper you deleted months ago:

```md
<!-- .kiro/steering/code-style.md -->
# Code style
Shared helpers live in `src/legacy/helpers.ts`.     ← file no longer exists
Prefer small pure functions.
```

Linters pass this file. The agent loads it on every run and is told to follow a path that isn't there.

Still Kiroween reports it with the evidence attached:

| | |
|---|---|
| **Ghost** | `dead-path` (possessing) |
| **Evidence** | `Referenced path src/legacy/helpers.ts does not exist.` at the exact line |
| **Haunts** | every agent that loads this steering file |
| **Exorcise** | Quick Fix removes the line and leaves a note to pick the new path |

No evidence, no ghost. Everything the panel shows traces back to a file and a line.

## Why this exists

Files in `.kiro/` never tell you when they stop working. A path gets deleted and the steering still points at it. A hook written before Kiro 1.0 sits in `.kiro/hooks/` looking healthy. An old agent profile keeps a `toolsSettings` block that says `npm publish` is denied, but Kiro CLI V3 and IDE 1.0 no longer read that block, so the file says "denied" while the command runs.

Rules steer agents. When a rule rots, the agent gets steered by something nobody is watching, and nothing on screen says so. I wanted that to be visible, and urgent in proportion to how long it has been ignored. That is why neglect makes the room scarier: the scare is an alarm, shown only when a real problem has been left alone.

## What it finds

Five checks, each on files that exist but no longer take effect:

| Evidence | What it means | Ghost |
| --- | --- | --- |
| `dead-path` | A steering file points to a relative path that does not exist. | Possessing |
| `legacy-hook` | An enabled pre-1.0 `.kiro.hook` file still needs migration to the v1 hook format. | Zombie |
| `legacy-agent` | An agent profile keeps obsolete `toolsSettings` or `allowedTools`. A ban listed only there is not enforced. | Zombie |
| `zero-match` | A `fileMatch` steering pattern matches no files, so the rule never loads. | Wandering |
| `broken-hook` | A v1 hook points to a script that does not exist. | Wandering |

Disabled hooks, manual hooks and rules that are merely old are not ghosts. Format rules follow the official Kiro docs ([notes](.kiro/steering/tech.md)).

## What you get in the IDE

| Fresh | Neglected for weeks | After exorcism |
|---|---|---|
| ![The cozy clay office: elves at their desks, five rule props on the wall](docs/readme/stage-1-cute.png) | ![The same office at the final stage: four-tone dither everywhere, red eyes on the possessed elves](docs/readme/stage-3-final.png) | ![After three ghosts are exorcised their props are gone and the room is cozy again](docs/readme/stage-4-exorcised.png) |

- **Office panel.** Your `.kiro/agents` are characters at their desks. Ghosts sit on the wall as props.
- **Possession.** A ghost haunts only the agents that actually load its rule. Healthy agents stay clean until the final stage.
- **Rot over time.** Spread is computed from the file's last git change and today's date. After a one-week grace period it grows until the whole room collapses. Fresh rules never rot.
- **Editor diagnostics.** Wavy underlines on dead rules, with the evidence on hover.
- **Exorcise.** A Quick Fix edits the file, or shows the migration (for example the v1 hook JSON) when an automatic edit would be unsafe. The prop returns to Christmas.
- **Status bar.** A one-glance summary of how haunted the workspace is.
- **Live agent runs.** When `scripts/kiro-loop.sh` is running an agent, its character gets up and works with a model badge.

## Built by a controlled agent pipeline

The subject is rules that steer agents, so the project was built that way. Five Kiro agents each owned one spec and one folder. They ran unattended under permission rules, and a harness re-checked every "done" claim.

| | |
|---|---|
| Spec tasks completed by agents | **60 / 61** |
| Fresh Kiro CLI sessions | 69 over 111.8 h |
| "Done" claims re-verified by the harness | 58, with 0 false completions |
| Broken builds caught before the next task | 1 |
| Stalls stopped automatically | 5 |
| Integrity alarms | 1 (a false alarm) |
| Scope flags | 6 (5 tool output, 1 regenerated sample) |
| Human interventions logged | 2 |
| Tests | 433, including property-based tests of the scanner |

Generated from run logs by `npm run report`. Read it in [`docs/PIPELINE_REPORT.md`](docs/PIPELINE_REPORT.md). The specs, steering, hooks and agents are in [`.kiro/`](.kiro). How each Kiro feature was used: [`docs/submission/KIRO_WRITEUP.md`](docs/submission/KIRO_WRITEUP.md).

It was built during finals week. The agents worked while I studied, and I made the calls they stopped for. The demo video was also made in Kiro: a Kiro IDE session wrote the recording scripts, drove the IDE, added the captions and cut the video.

The full story, from the rules I wrote to where the design got stuck, is in the blog post: [English (dev.to)](https://dev.to/chan_park/still-kiroween-my-hackathon-ran-into-finals-week-so-kiro-agents-worked-while-i-studied-3eb5) · [한국어 (velog)](https://velog.io/@parkc31/Still-Kiroween-%EC%8B%9C%ED%97%98%EA%B8%B0%EA%B0%84%EA%B3%BC-%EA%B2%B9%EC%B9%9C-%ED%95%B4%EC%BB%A4%ED%86%A4%EC%9D%98-%EC%95%85%EB%AA%BD-%EA%B7%B8%EB%A6%AC%EA%B3%A0-%EA%B3%B5%EB%B6%80%ED%95%98%EB%8A%94-%EB%8F%99%EC%95%88-%EC%9D%BC%ED%95%9C-Kiro-%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8%EB%93%A4).

## How it works

```
 .kiro/ files + git dates          pure functions, no Date.now / Math.random
        │
        ▼
   scanner (5 checks) ──► ghosts + evidence ──► possession map (rule → agent)
                                                       │
   today's date ─► haunting (spread 0..1) ─────────────┤
                                                       ▼
                                      scene engine ─► clay skin (Canvas 2D)
                                                       │
                              ┌────────────────────────┴───────────────┐
                              ▼                                        ▼
                  Kiro IDE extension host                   static web demo (Vite)
              diagnostics · hover · Quick Fix             samples · replay · Let it rot
```

TypeScript (strict), no UI framework, two runtime dependencies (`yaml`, `picomatch`).

## Run it locally

Requires Node.js 20+ and a git clone. A ZIP download has no git metadata, so one snapshot test fails there.

```bash
npm ci
npm run dev       # web demo on a local Vite server
npm run verify    # typecheck + tests + build
npm run package   # build the .vsix
```

Scan any local git repo into a snapshot with `npm run snapshot -- <repo> <out.json> <name>`. Open VSX publishing is planned. The release `.vsix` is the supported install route for now.

## Disclosure

- Built during the Kiroween 2026 submission period (Oct 30 – Dec 4, 2026).
- `.kiro/` also contains configuration from **Everything Claude Code** (ECC, MIT, © Affaan Mustafa, see `.kiro/ECC-LICENSE`): the agents, skills and steering files not listed in `.kiro/steering/structure.md`. They were installed as a starter config. The self-scan flagged eight of the starter agent profiles (old `allowedTools` blocks) and one pre-1.0 hook. The eight profiles were exorcised. The hook (`.kiro/hooks/security-check-on-create.kiro.hook`) is left in place on purpose, so the dogfood sample has a real ghost to show.
- The autonomous-run environment (steering, specs, agent permissions, loop scripts) was prepared by the author with help from Claude. Implementation tasks were executed by Kiro agents (see the pipeline report).
- The character, room and prop art was generated with OpenAI's GPT image generation during the hackathon. Code draws the rot, eyes, labels and all motion on top.
- The demo video was recorded, captioned and edited by a Kiro IDE session. AI-generated media in it is labeled in the video description.
- The specs, steering files and agent prompts in `.kiro/`, and the Kiro usage logs and design reviews linked from the write-up, were written in Korean during the build and translated to English on Dec 4 for judging. The Korean originals are in [`docs/ko/`](docs/ko/).

## License

[MIT](LICENSE)

<div align="center">

*Your .kiro is haunted. The longer October's rules linger, the scarier Christmas gets.*

</div>
