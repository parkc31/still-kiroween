# Requirements — haunted-panel (spec C)

## Introduction
The panel app **shared by** the extension side panel and the web demo. Scene (B) + PIPELINE list + GHOSTS list + message adapter. In web demo mode it provides sample repositories, playback of a recorded pipeline run, and "Let it rot" playback.
Before integration, develop against `src/panel/fakes.ts`; in the "(main only)" task, switch only the one file `src/panel/engine.ts` to the real scanner/scene. Wording comes from the design.md table as is (English).

## Requirement 1 — Engine boundary and modes
1. Panel code imports scan/hauntingAt/exorcise/createScene only from `src/panel/engine.ts`.
2. Modes: `host` (extension webview — receives data in HostToPanel messages, sends requests as PanelToHost) / `web` (web demo — runs on built-in samples and recorded runs). Inside a webview, host if `acquireVsCodeApi` exists, otherwise web.

## Requirement 2 — Panel UI
1. Header (STILL KIROWEEN · N% haunted), scene canvas, PIPELINE (agent, model, progress bar n/m, status text), GHOSTS (rule → targets, stage badge text), and "All clear. Merry Christmas." when there are 0 ghosts.
2. At the final stage, "Not directly affected" on healthy agent rows.
3. Clicking the scene and selecting in the list select the same ghost. In host mode, picking a ghost sends an `openRule` message and Exorcise sends an `exorcise` message.

## Requirement 3 — Web demo
1. Samples: `haunted-demo`, `christmas-ready`, `still-kiroween` (only if present). Sample JSON is a RepoSnapshot made with `scripts/snapshot.mjs`.
2. Recorded-run playback: play `src/samples/runs/<name>.jsonl` (a list of PipelineEvent) with time compressed → characters work and show done/blocked effects. With no recording, the characters just sit.
3. "Let it rot": raise today's date offset from 0 to (the days needed to reach the final stage) over 20 seconds. Pressing it again goes back to the start.
4. Exorcise: remove the ghost for this session only + show the diff + Copy fix (clipboard, falling back to a textarea). Undo is possible.
5. URL parameters `?sample=&rot=1&seconds=&replay=<name>&select=` (for recording the demo).

## Requirement 4 — Quality
1. State is managed by a pure reducer (selectSample, setRuns, setScan, rotTick, select, exorcise, undo).
2. Keyboard: ↑↓ moves in the list, Enter selects, E exorcises.
3. e2e (Playwright, web build): load haunted-demo → haunted % rises after Let it rot → the count drops when a ghost is exorcised → 4 screenshots in `e2e/screenshots/`.
4. README.md (English): introduction, a place for the web demo link, a place for screenshots, the 5 checks, extension install (.vsix / Open VSX), Pipeline report link, running locally, **steps to install the .vsix in Kiro IDE (Extensions → … → Install from VSIX)**, a note on free and unlimited access during the judging period (~2027-01-29), and a **Disclosure section** (keep it as below: do not delete the existing `## Disclosure` content in the README).
