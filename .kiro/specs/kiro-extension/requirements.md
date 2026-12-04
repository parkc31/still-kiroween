# Requirements — kiro-extension (spec D)

## Introduction
The Kiro IDE (Code OSS based, Open VSX) extension host. It scans the workspace's `.kiro` and provides editor diagnostics, hovers, Quick Fix, explorer badges and a status bar item, and it shows the panel app (spec C build `dist/`) in a side panel webview and sends it data. It watches runner state (`.still-kiroween/runs/*.json`) and passes it to the panel.
`vscode` is imported only in `src/extension/**`. Logic is split into pure modules without vscode and tested in node. Before integration, develop against `src/extension/fakes.ts` (fake scan); in the "(main only)" task, replace only `src/extension/engine.ts`.

## Requirement 1 — Activation and snapshot
1. Activates in a workspace that has `.kiro` (`workspaceContains:.kiro`, already declared in package.json).
2. Snapshot: the workspace file list (excluding `.gitignore`·node_modules·dist, up to 20,000 files), the contents of `.kiro/**` and package.json, and a date per `.kiro/**` file = `git log -1 --format=%cs -- <file>` (the file's mtime date when git is missing or fails). `source: 'workspace'`, `scannedAt` = today.
3. Look up the git date once per file and cache the result. On each save event, look up only that file again.

## Requirement 2 — Editor integration
1. DiagnosticCollection `Still Kiroween`: possessing·zombie → Error, wandering → Warning. Line = Evidence.line (0 if missing).
2. HoverProvider: on a ghost line, Why it's a ghost / Possesses (agents + the model, if a loop is running that agent) / Neglected N days / What it does.
3. CodeActionProvider: Quick Fix "Exorcise: <title>" — applies Exorcism.edits as a WorkspaceEdit. If edits is empty, opens a document showing the diff.
4. FileDecorationProvider: a 👻 badge on ghost rule files.
5. StatusBarItem: `👻 N ghosts · M agents working · K denied` (K when events.jsonl has a denied count). Warning background when a ghost is at the final stage.

## Requirement 3 — Panel webview
1. WebviewViewProvider `stillKiroween.room`: loads `dist/index.html` with its assets rewritten to webview URIs, and sets a CSP (script nonce).
2. Panel `ready` → send a `scan` message. When runner state changes, a `runs` message. `openRule` → open that file and line. `exorcise` → apply the same edit as the Quick Fix, then `exorcised`.

## Requirement 4 — Watching and performance
1. FileSystemWatcher: `.kiro/**`, `package.json`, lock files → rescan after a 300ms debounce. `.still-kiroween/runs/*.json` → update runs.
2. Rescans do not block the UI (asynchronous; duplicate requests while one is running are merged into one).
3. On the first focus after midnight each day, recalculate with today's date (updates days neglected).

## Requirement 5 — Commands and packaging
1. Commands: `stillKiroween.rescan`, `stillKiroween.exorcise` (the ghost at the current cursor), `stillKiroween.showReport` (opens docs/PIPELINE_REPORT.md).
2. `npm run package` builds the `.vsix`. The human maintains `.vscodeignore`.
