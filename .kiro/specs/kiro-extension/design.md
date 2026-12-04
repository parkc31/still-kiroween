# Design — kiro-extension (spec D)

## Files (owned by spec D)
```
src/extension/
├── extension.ts          # activate/deactivate — registration only, no logic
├── engine.ts             # ★ fakes before integration, ../scanner after
├── fakes.ts
├── workspaceSnapshot.ts  # pure: (fileList, readFile, dateOf, today) → RepoSnapshot (uses scanner.buildSnapshot after integration)
├── gitDates.ts           # git log -1 via child_process (injectable exec) + cache
├── diagnostics.ts        # pure: ScanResult → { file, line, severity, message }[]  + vscode adapter
├── hover.ts              # pure: (ghost, runs, today) → markdown string
├── codeActions.ts        # pure: Exorcism → { edits | diffDoc }
├── statusBar.ts          # pure: text calculation
├── runsWatcher.ts        # reads and validates .still-kiroween/runs/*.json (ignores invalid JSON)
├── panelProvider.ts      # WebviewViewProvider, HTML generation (split into a pure function), message handling
└── vscodeAdapters.ts     # thin layer that maps the pure results above onto the vscode API
tests/extension/*.test.ts  # pure modules only, no vscode
scripts/build-ext.mjs      # (may be edited if needed)
```

## Test strategy
- Unit tests for the pure modules + property: the diagnostics count equals the ghost count, same input same output.
- Keep the vscode adapters thin and untested (the human checks them directly in Kiro IDE at G2 — run the extension development host: `F5` in Kiro IDE, or install the `.vsix`).
- Webview HTML generation as a pure function: test asset path rewriting and that the CSP nonce is included.
