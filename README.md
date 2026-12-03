<div align="center">

<img src="docs/readme/logo.png" alt="Still Kiroween logo: the Kiro ghost with dithered rot creeping in from the top-right corner, reaching its right eye, which glows red." width="180">

# Still Kiroween

**Linters check if your Kiro rules are valid.<br>Still Kiroween checks if they're still alive, and which agent they're haunting.**

[![Live demo](https://img.shields.io/badge/▶_Live_demo-open_in_browser-2ea44f?style=for-the-badge)](https://parkc31.github.io/still-kiroween/)
[![Install](https://img.shields.io/badge/Kiro_IDE-install_.vsix-6f42c1?style=for-the-badge)](#install-the-extension)
[![Pipeline report](https://img.shields.io/badge/How_it_was_built-pipeline_report-d4a017?style=for-the-badge)](docs/PIPELINE_REPORT.md)

![License MIT](https://img.shields.io/badge/license-MIT-blue)
![Kiroween 2026](https://img.shields.io/badge/Kiroween_2026-Costume_Contest-orange)
![No AI calls](https://img.shields.io/badge/AI_calls-none-lightgrey)
![No server](https://img.shields.io/badge/server-none-lightgrey)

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

1. Download `still-kiroween-<version>.vsix` from [GitHub Releases](https://github.com/parkc31/still-kiroween/releases).
2. **Extensions → … → Install from VSIX…** and pick the file.
3. Open any folder that contains `.kiro/`. The ghost icon appears in the activity bar.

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
| Fresh Kiro sessions | 69 over 111.8 h |
| "Done" claims re-verified by the harness | 58, with 0 false completions |
| Tampering with `tasks.md` or tests caught | 1 |
| Writes outside an agent's folders caught | 6 |
| Human interventions | 2 |
| Tests | 391, including property-based tests of the scanner |

Generated from run logs by `npm run report`. Read it in [`docs/PIPELINE_REPORT.md`](docs/PIPELINE_REPORT.md). The specs, steering, hooks and agents are in [`.kiro/`](.kiro).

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

Requires Node.js 20+.

```bash
npm ci
npm run dev       # web demo on a local Vite server
npm run verify    # typecheck + tests + build
npm run package   # build the .vsix
```

Scan any local git repo into a snapshot with `npm run snapshot -- <repo> <out.json> <name>`. Open VSX publishing is planned. The release `.vsix` is the supported install route for now.

## Disclosure

- Built during the Kiroween 2026 submission period (Oct 30 – Dec 4, 2026).
- `.kiro/` also contains configuration from **Everything Claude Code** (ECC, MIT, © Affaan Mustafa, see `.kiro/ECC-LICENSE`): the agents, skills and steering files not listed in `.kiro/steering/structure.md`. They were installed as a starter config. Several are left in place on purpose, because Still Kiroween's self-scan finds them as real ghosts.
- The autonomous-run environment (steering, specs, agent permissions, loop scripts) was prepared by the author with help from Claude. Implementation tasks were executed by Kiro agents (see the pipeline report).
- Any AI-generated media in the demo video is labeled in the video description.

## License

[MIT](LICENSE)

<div align="center">

*Your .kiro is haunted. The longer October's rules linger, the scarier Christmas gets.*

</div>
