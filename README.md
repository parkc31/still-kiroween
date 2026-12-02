# Still Kiroween 👻🎄

> **Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting.**

[Open the web demo](https://parkc31.github.io/still-kiroween/) · [Read the pipeline report](docs/PIPELINE_REPORT.md) · [Browse screenshots](#screenshots)

Still Kiroween is a Kiro IDE extension and static web demo for finding `.kiro` rules that still exist but no longer work. It turns verified stale-rule evidence into ghosts in a Christmas office, shows which agents inherit a haunted rule, and lets you exorcise supported findings with a Quick Fix.

**Your .kiro is haunted. The longer October's rules linger, the scarier Christmas gets.**

The web demo includes a controlled sample repository, a recorded pipeline replay, and **Let it rot**, which advances the sample through its deterministic haunting stages. The extension scans local workspace files only. It makes no server requests, does not require an API key, and does not call an AI service.

## Web demo

Visit [the hosted demo](https://parkc31.github.io/still-kiroween/). Choose **haunted-demo** to see all five evidence types, use **Let it rot** to advance the room, and select a ghost to inspect the evidence and proposed fix.

The demo remains free and available without limits throughout the judging period, through **January 29, 2027**.

## What it finds

Still Kiroween reports only rules with evidence that they are present but no longer effective.

| Evidence | What it means | Ghost |
| --- | --- | --- |
| `dead-path` | A steering file points to a relative file path that does not exist. | Possessing |
| `legacy-hook` | An enabled pre-1.0 `.kiro.hook` file will need migration to the current hook format. | Zombie |
| `legacy-agent` | An agent profile still contains obsolete `toolsSettings` or `allowedTools`; an old deny rule may no longer protect a command. | Zombie |
| `zero-match` | A `fileMatch` steering pattern matches no files, so the rule never loads. | Wandering |
| `broken-hook` | A v1 hook points to a script that does not exist. | Wandering |

Every finding includes the source line and excerpt that produced it. The office darkens only as a finding ages. Until a final-stage haunting, agents without a direct possession remain visibly unaffected.

## Screenshots

| Haunted demo | Rotting office |
| --- | --- |
| ![Haunted demo panel](e2e/screenshots/01-haunted-demo.png) | ![Rotting office panel](e2e/screenshots/02-rotting.png) |

| Selected evidence | Exorcised result |
| --- | --- |
| ![Selected ghost detail](e2e/screenshots/03-selected-ghost.png) | ![Exorcised demo panel](e2e/screenshots/04-exorcised.png) |

## Install the extension

### From a `.vsix` release

1. Download the `still-kiroween-<version>.vsix` asset from the [GitHub Releases page](https://github.com/parkc31/still-kiroween/releases).
2. Open **Extensions** in Kiro IDE.
3. Select the **…** menu in the Extensions view.
4. Choose **Install from VSIX…**.
5. Select the downloaded `.vsix` file and reload the IDE if prompted.

### From Open VSX

When the Open VSX listing is published, install **Still Kiroween** from the Extensions view by searching for its name, or use the [Open VSX listing placeholder](https://open-vsx.org/). The GitHub Release `.vsix` remains the direct installation option.

## Run locally

Prerequisites: Node.js 20 or later and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite to use the web demo. To run the complete verification suite:

```bash
npm run verify
```

To build a distributable extension package:

```bash
npm run package
```

This writes a `.vsix` file in the repository root. Install it through **Extensions → … → Install from VSIX…** in Kiro IDE.

## How it was made

Still Kiroween was built through a controlled Kiro-agent pipeline with specs, steering rules, custom agents, and verification gates. The process records task state, command checks, and test results. See the generated [pipeline report](docs/PIPELINE_REPORT.md) for the current record.

## Disclosure
- Built during the Kiroween 2026 submission period (Oct 30 – Dec 4, 2026).
- `.kiro/` also contains configuration from **Everything Claude Code** (ECC, MIT, © Affaan Mustafa — see `.kiro/ECC-LICENSE`): the agents, skills and steering files not listed in `.kiro/steering/structure.md`. They were installed as a starter config; several are deliberately left in place because Still Kiroween's self-scan finds them as real ghosts.
- The autonomous-run environment (steering, specs, agent permissions, loop scripts) was prepared by the author with help from Claude; implementation tasks were executed by Kiro agents (see `docs/PIPELINE_REPORT.md`).
- Any AI-generated media in the demo video is labeled in the video description.

## License

[MIT](LICENSE)
