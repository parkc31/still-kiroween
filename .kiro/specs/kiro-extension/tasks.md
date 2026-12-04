# Implementation Plan — kiro-extension (spec D)

> Rules: `.kiro/steering/autonomy.md`. Owns: `src/extension/**`, `tests/extension/**`, `scripts/build-ext.mjs`.
> 1~8 can run in parallel on the fake engine. "(main only)" runs only on main. vscode is imported only in extension.ts·vscodeAdapters.ts·panelProvider.ts.

- [x] 1. Engine boundary, fake engine, workspace snapshot (pure)
  - Verify: `npx vitest run tests/extension/workspaceSnapshot.test.ts`
  - _Requirements: 1.2_
- [x] 2. git date lookup + cache (injected exec)
  - Verify: `npx vitest run tests/extension/gitDates.test.ts`
  - _Requirements: 1.2, 1.3_
- [x] 3. Diagnostic, hover and status bar text (pure)
  - Verify: `npx vitest run tests/extension/diagnostics.test.ts tests/extension/hover.test.ts tests/extension/statusBar.test.ts`
  - _Requirements: 2.1, 2.2, 2.5_
- [x] 4. Quick Fix edit calculation (pure)
  - Verify: `npx vitest run tests/extension/codeActions.test.ts`
  - _Requirements: 2.3_
- [x] 5. Runner state watching (`runsWatcher.ts`)
  - Verify: `npx vitest run tests/extension/runsWatcher.test.ts`
  - _Requirements: 4.1_
- [x] 6. Webview HTML generation and message handling (pure part + provider)
  - Verify: `npx vitest run tests/extension/panelProvider.test.ts`
  - _Requirements: 3.1, 3.2_
- [x] 7. vscode adapters and activate registration (diagnostics, hover, Quick Fix, file badges, status bar, commands, watching, debounce)
  - Verify: `npm run build:ext && npx tsc --noEmit`
  - _Requirements: 1.1, 2.1–2.5, 4.1–4.3, 5.1_
- [x] 8. Packaging check
  - Verify: `npm run package`
  - _Requirements: 5.2_
- [x] 9. (main only) Real engine integration (replace `engine.ts`) + a test checking the diagnostic count on the demo repository snapshot
  - Verify: `npx vitest run tests/extension/integration.test.ts && npm run package`
