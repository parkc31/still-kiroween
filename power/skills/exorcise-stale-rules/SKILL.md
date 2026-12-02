---
name: exorcise-stale-rules
description: Use when inspecting a Kiro workspace for rules that still exist but Kiro no longer loads or follows.
---

# Exorcise stale Kiro rules

Inspect the workspace files directly. Do not run a scanner or execute project code. Report only the five evidence types in this guide. A file is not stale merely because it is old.

## Manual inspection sequence

1. Read `.kiro/steering/*.md`, `.kiro/hooks/*`, and `.kiro/agents/*.json`.
2. For every finding, record the rule file, the exact line, and a short source excerpt.
3. Check the relevant target file or configuration before calling a reference broken.
4. Propose the smallest repair that restores Kiro's current behavior. Do not apply an edit unless the user asks.
5. Do not diagnose content disagreements, task lists, or unsupported file types as ghosts.

`GRACE_DAYS = 7` only controls the visual spread after a finding. It does not create a finding. A rule can be cute for the first 7 days, then become more alarming if it remains unfixed.

## dead-path

**Find it.** In the body of each steering Markdown file, inspect relative references in inline backticks, Markdown links, and `#[[file:...]]`. Ignore fenced code blocks, URLs, globs containing `*`, absolute paths, home-relative paths, and command text. Resolve `../` references from `.kiro/steering/`. The reference is broken only when no tracked workspace file exists at that path or below a referenced directory.

**Why it is risky.** The agent is instructed to follow a file that does not exist, so the steering can misdirect work without producing a Kiro format error.

**Fix it.** Choose the real replacement path, or delete the obsolete instruction. Keep the fix manual when the correct replacement is unknown.

**Example.** `Read \`src/legacy/helpers.ts\`.` is a `dead-path` when `src/legacy/helpers.ts` is absent. Replace it with the current helper path or remove the sentence.

## legacy-hook

**Find it.** Inspect `.kiro/hooks/*.kiro.hook`. It is a finding only when its JSON is valid, `enabled` is not `false`, and `when.type` is not `userTriggered`. Legacy files need migration because current Kiro reads v1 JSON hooks from `.kiro/hooks/*.json`.

**Why it is risky.** A pre-1.0 hook can look enabled while current Kiro does not load it as a v1 hook.

**Fix it.** Create a v1 JSON hook and verify its action before retiring the legacy file. Convert the trigger with this table. When converting legacy `when.patterns`, translate the glob array to a regex matcher and check the regex manually. Map `then.type: askAgent` to `action.type: agent` with `prompt`; map `runCommand` to `action.type: command` with `command`.

| Legacy `when.type` | v1 `trigger` |
| --- | --- |
| `agentSpawn` | `SessionStart` |
| `agentStop` | `Stop` |
| `promptSubmit` | `UserPromptSubmit` |
| `preToolUse` | `PreToolUse` |
| `postToolUse` | `PostToolUse` |
| `fileCreated` | `PostFileCreate` |
| `fileEdited` | `PostFileSave` |
| `fileDeleted` | `PostFileDelete` |
| `preTaskExecution` | `PreTaskExec` |
| `postTaskExecution` | `PostTaskExec` |
| `userTriggered` | manual steering instead; no v1 trigger |

**Example.** A legacy hook with `"when": { "type": "fileEdited" }` and `"then": { "type": "runCommand", "command": "npm test" }` becomes a v1 hook with `"trigger": "PostFileSave"` and `"action": { "type": "command", "command": "npm test" }`.

## legacy-agent

**Find it.** Inspect each `.kiro/agents/*.json` profile for top-level `toolsSettings` or `allowedTools`. Then inspect `permissions.rules` for shell rules whose `capability` is `shell`, `effect` is `deny`, and whose `match` contains each migrated denied command. Convert only a trailing `.*` to `*` when comparing an old `toolsSettings.shell.deniedCommands` entry.

**Why it is risky.** Kiro CLI V3 and Kiro IDE 1.0 do not read `toolsSettings`, and `allowedTools` is a CLI 2.x field. After automatic migration, the old blocks can remain in the profile and falsely suggest a command is denied.

**Fix it.** If a legacy denied command is missing from `permissions.rules`, add the equivalent shell deny rule, then remove `toolsSettings` and `allowedTools` after reviewing the full permissions policy. If `permissions` already has matching denies, remove the obsolete blocks. If `permissions` is absent, use `/upgrade-agent <name>` or allow the next Kiro load to convert it, then review the generated permissions before deleting legacy fields.

**Example.** `"deniedCommands": ["npm publish.*"]` without a shell deny `match` for `npm publish*` is a `legacy-agent` finding: the old block says it is denied, but current Kiro can allow it.

## zero-match

**Find it.** Read front matter in each steering file. For `inclusion: fileMatch`, compare every `fileMatchPattern` against all workspace files, including dotfiles. A pattern without `/` also matches basenames in subdirectories. Report a finding only when none of its patterns match any file.

**Why it is risky.** The steering looks configured but cannot load for any workspace file.

**Fix it.** Correct the pattern to match intended files, or delete the file-match rule if it is obsolete.

**Example.** A steering file with `inclusion: fileMatch` and `fileMatchPattern: "api/**/*.go"` is a `zero-match` finding in a workspace with no matching Go files.

## broken-hook

**Find it.** Inspect v1 `.kiro/hooks/*.json` files with `"version": "v1"`. For each command action, locate relative command tokens ending in `.sh`, `.mjs`, `.js`, `.ts`, or `.py`. Ignore template tokens such as `{{filePath}}`. Check whether each referenced script exists in the workspace.

**Why it is risky.** The hook loads, but its command cannot run the script it names.

**Fix it.** Restore the script, correct the relative path, or remove the command action if it is no longer needed.

**Example.** `"action": { "type": "command", "command": "node scripts/lint-on-save.mjs" }` is a `broken-hook` finding when `scripts/lint-on-save.mjs` is absent.

## Report format

For each confirmed finding, write one concise English sentence with the code (`dead-path`, `legacy-hook`, `legacy-agent`, `zero-match`, or `broken-hook`), the rule path, source line, source excerpt, and proposed repair. Keep unrelated healthy rules out of the report.
