---
inclusion: always
name: tech
description: Tech stack, commands, pinned dependencies, test rules, and the Kiro format change table (the grounds for the legacy checks).
---

# Technical rules

## Stack (do not change)
- TypeScript (strict), no framework (vanilla DOM render functions)
- **Extension host**: VS Code Extension API (`engines.vscode` ^1.90, Kiro IDE = based on Code OSS, Open VSX). Bundled to `dist-ext/extension.js` with `esbuild` (CommonJS, external: vscode)
- **Panel/web demo**: built to `dist/` with Vite. The extension webview loads the same bundle, and GitHub Pages deploys it as the web demo
- **Scene**: Canvas 2D. The engine (layout, spread, state machine) is pure functions; drawing is in skin modules (the `Skin` interface is in contracts.ts). The art style is soft 3D clay (design.md) — drawn in code without image files
- Runtime dependencies: `yaml`, `picomatch`. Add nothing else.
- Dev dependencies: `vitest`, `fast-check`, `@playwright/test`, `typescript`, `vite`, `esbuild`, `@types/vscode`, `@vscode/vsce`
- Deployment: web demo = GitHub Pages (`base: './'`), extension = `.vsix` (GitHub Release) + (Should) Open VSX

## Commands
| Command | Purpose |
|---|---|
| `npm run dev` | dev server |
| `npm run typecheck` | type check |
| `npm test` | unit + property tests (vitest run) |
| `npm run verify` | typecheck + test + build. **the default done criterion for every task** |
| `npm run e2e` | Playwright (against the panel web build) |
| `npm run build:ext` | extension bundle (`dist-ext/extension.js`) |
| `npm run package` | build the `.vsix` (`vsce package`) |
| `npm run report` | generate the pipeline report `docs/PIPELINE_REPORT.md` |
| `npm run snapshot -- <repo-path> <out.json> <name>` | local git repository → snapshot JSON |
| `npm run self-scan` | snapshot this repository, update `src/samples/still-kiroween.json`, then print a ghost summary |

## Dependency rules
- Do not run `npm install` or edit `package.json` (also blocked by permissions). If needed, use the BLOCKED procedure (autonomy.md).
- Solve problems with standard browser APIs and the dependencies above.

## Code rules
- Contract types live only in `src/contracts.ts`. Do not edit it (blocked by permissions). If it must change, write a proposal in `docs/contract-changes.md` and work around it with the existing contract.
- Import the `vscode` module only in `src/extension/**`. Everything else must be testable in node without vscode.
- Scanner and scene calculations are **pure functions**: the same input gives the same output. Do not use the DOM, `Date.now()` or `Math.random()` (scene animation randomness uses a seeded function).
- Keep each file to 400 lines or fewer. Split functions longer than 50 lines.
- Paths are always POSIX (`/`), relative to the repository root, with any leading `./` removed.
- Do not leave `console.log` (except in scripts).

## Test rules
- Write tests with every task. Test files go in `tests/<area>/*.test.ts`.
- Property-based tests (fast-check) cover only the properties written in the spec. Keep the default run count (100).
- For pixel rendering, build an RGBA buffer with a pure function and test the buffer (in node, without canvas).
- When a test fails, do not delete or weaken it. Fix the code.

## Kiro format changes (grounds for the legacy-hook · legacy-agent checks, checked against the official docs on 2026-11-27)
- Sources: https://kiro.dev/docs/ide/whats-new-v1/hooks/ , https://kiro.dev/docs/custom-agents/configuration-reference/ , https://kiro.dev/docs/cli/v3/hooks-migration/
- Kiro IDE 1.0: old `.kiro.hook` files are migrated with the upgrade badge in the Agent Hooks panel. Only `userTriggered` hooks keep running, with a legacy label.
- New format: `.kiro/hooks/*.json`, `{ "version": "v1", "hooks": [{ name, trigger, matcher?, action: { type: "command"|"agent", command|prompt } }] }`. The IDE and the CLI read the same file.
- Trigger name mapping (used as is in exorcism diffs):
| Old `when.type` | v1 `trigger` |
|---|---|
| agentSpawn | SessionStart |
| agentStop | Stop |
| promptSubmit | UserPromptSubmit |
| preToolUse | PreToolUse |
| postToolUse | PostToolUse |
| fileCreated | PostFileCreate |
| fileEdited | PostFileSave |
| fileDeleted | PostFileDelete |
| preTaskExecution | PreTaskExec |
| postTaskExecution | PostTaskExec |
| userTriggered | (none — replaced by a manual steering file; not checked) |
- Converting old `when.patterns` (a glob array) → v1 `matcher` (a regex) adds "check the regex" as a `note` in the exorcism diff. `then.type`: `askAgent` → `agent` (prompt), `runCommand` → `command`.
- Agents: "CLI V3 and IDE 1.0 don't read `toolsSettings`." `allowedTools` is a CLI 2.x field.
- **Measured (2026-11-28, Kiro CLI 3.6.2)**: an old JSON profile without `permissions` is not skipped; it is **upgraded to V3 automatically on first load**. Log: `[agent] Upgraded …/tester.json to the V3 format; the original is saved as …/tester.json.bak`. Result of the upgrade:
  - `toolsSettings.shell.deniedCommands: ["git push.*"]` → `{ "capability": "shell", "match": ["git push*"], "effect": "deny" }` in `permissions.rules` (trailing `.*` → `*`)
  - `allowedTools: ["read","shell"]` → `fs_read` allow, `shell` allow (everything)
  - The old `allowedTools`·`toolsSettings` blocks **stay as they are**, and `"kiroUpgrade": { "revision", "fingerprint", "source" }` is added. The original is saved as `.json.bak`.
  - So a denied command added to `toolsSettings` after the upgrade has no effect in Kiro IDE 1.0 or CLI V3 until the upgrade runs again → the legacy-agent (a) check.
- Workspace settings are stored in `.kiro/settings/cli.json`. Example: `{ "chat.disableInheritingDefaultResources": true }`. Do not commit `cli.json.lock` in the same folder (it is ignored locally).
