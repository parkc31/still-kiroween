# Requirements — ghost-scanner (spec A)

## Introduction
A pure TypeScript engine that reads the `.kiro` folder, finds stale rules with evidence (ghosts), and works out which agents they possess, how far they have spread as of today, and how to exorcise them.
The source of truth for the checks is `.kiro/steering/product.md` and `tech.md`. If they conflict with this document, steering wins.
The public API is `scan`, `hauntingAt` and `exorcise` in `src/scanner/index.ts`, with the signatures `ScanFn`, `HauntingAtFn` and `ExorciseFn` from `src/contracts.ts`.

## Requirement 1 — Snapshot normalization
**User Story:** As a developer, I want every snapshot scanned the same way wherever it came from, so that results do not depend on the source.

#### Acceptance Criteria
1. WHEN a snapshot path contains `./`, `\` or duplicate slashes THEN the system SHALL normalize it to a POSIX relative path.
2. WHEN a path is in `contents` but not in `files` THEN the system SHALL treat that path as included in `files`.
3. WHEN a `.kiro` file is missing from `lastModified` THEN the system SHALL use `scannedAt` as that file's date.
4. The system SHALL NOT mutate the input snapshot object.
5. The system SHALL provide a `buildSnapshot({ name, source, isDemo, scannedAt, files, readFile, lastModified })` helper that builds a snapshot without a file system (shared by extension D and the scripts). `readFile` is called only for `.kiro/**` and `package.json`.

## Requirement 2 — Rule file parsing
**User Story:** As a developer, I want steering, spec, hook and agent files interpreted in the format Kiro actually uses.

#### Acceptance Criteria
1. WHEN a steering file has YAML front matter THEN the system SHALL read `inclusion` (always | fileMatch | manual | auto; always if missing) and `fileMatchPattern` (a string, a comma-separated string, or an array).
2. WHEN the front matter is broken THEN the system SHALL NOT throw, and SHALL treat the file as inclusion always with no patterns.
3. WHEN reading `.kiro/agents/*.json` THEN the system SHALL read `name` (the file name if missing) and the `resources` entries that start with `file://`, as globs with the prefix removed. Broken JSON is skipped.
4. WHEN `.kiro/agents/*.md` has front matter THEN the system SHALL read `name` and `resources` the same way.
5. WHEN reading `.kiro/hooks/*.kiro.hook` (old format: `enabled`, `when.type`, `when.patterns`, `then.type`, `then.command|prompt`) or `.kiro/hooks/*.json` (v1: `version`, `hooks[].name|trigger|matcher|action`) THEN the system SHALL extract the format (legacy | v1), whether it is enabled, the trigger, and relative script paths in the command (tokens ending in `.sh`, `.mjs`, `.js`, `.ts`, `.py`).
6. WHEN reading `.kiro/agents/*.json` THEN the system SHALL also record whether the top-level keys `toolsSettings`·`allowedTools`·`permissions`·`kiroUpgrade` exist, their line numbers, the `toolsSettings.shell.deniedCommands` list, and the shell deny `match` lists in `permissions.rules`. It also reads `chat.disableInheritingDefaultResources` from `.kiro/settings/cli.json` and passes it to the possession calculation.

## Requirement 3 — The 5 ghost checks
**User Story:** As a user, I want only rules with solid evidence shown as ghosts, so that I can trust the screen.

#### Acceptance Criteria
1. `dead-path`: WHEN the path that a backtick path, relative markdown link or `#[[file:path]]` in a steering body points to is not in `files` and no file starts with that path THEN the system SHALL create evidence. URLs, globs (`*`), absolute paths, tokens with neither an extension nor a slash, and commands inside code blocks are not treated as paths.
2. `legacy-hook`: WHEN a file name in `.kiro/hooks/` ends in `.kiro.hook`, its JSON `enabled` is not false, and `when.type` is not `userTriggered` THEN the system SHALL create evidence (excerpt: the `when.type` line). If the JSON is broken, skip it instead of creating evidence.
3. `legacy-agent`: WHEN `.kiro/agents/*.json` has a top-level `toolsSettings` or `allowedTools` THEN the system SHALL create evidence. There are three cases (measured on Kiro CLI 3.6.2 on 2026-11-28: an old profile is upgraded to V3 automatically on first load, `deniedCommands` moves to `permissions` deny rules, and the old block and the `kiroUpgrade` metadata stay in the file):
   - (a) **Mismatch** — if any entry in `toolsSettings.shell.deniedCommands`, after the regex→glob conversion (trailing `.*`→`*`), is missing from the `match` of `capability: "shell", effect: "deny"` in `permissions.rules`: message "toolsSettings denies `<cmd>`, but Kiro only reads permissions — this command is allowed.", maxStage scary.
   - (b) **Match** — if `permissions` exists and there is no mismatch: message "toolsSettings/allowedTools are no longer read; edit permissions instead.", maxStage suspicious.
   - (c) **Not upgraded** — if there is no `permissions`: message "Kiro will rewrite this profile on its next load; review the generated permissions.", maxStage suspicious.
4. `zero-match`: WHEN a steering file is `inclusion: fileMatch` and none of its patterns match any file in `files` THEN the system SHALL create evidence.
5. `broken-hook`: WHEN the script path that a `command` action in a v1 hook file (`.kiro/hooks/*.json`, `version: "v1"`) points to is not in `files` THEN the system SHALL create evidence (template tokens like `{{filePath}}` are not paths).
6. Each piece of evidence SHALL have a one-sentence English `message`, the original `excerpt` (up to 160 characters), and the `line` when known.
7. The system SHALL NOT run any check other than these 5. Age alone never makes a ghost.

## Requirement 4 — Ghost assembly and possession
**User Story:** As a user, I want to know which agents a ghost controls.

#### Acceptance Criteria
1. The system SHALL create one ghost per rule file with evidence, and put rule files without evidence in `healthyRules`.
2. A ghost's `kind` and `maxStage` follow its most severe evidence: possessing(scary) > zombie(scary) > wandering(suspicious).
3. Possession SHALL follow rules 1~4 of "Possession" in product.md exactly.
4. If there are no agent files, the system SHALL create one agent, `{ id: 'kiro', displayName: 'Kiro', resources: [], isDefault: true }`.
5. Ghost `id`s and the order of result arrays SHALL be deterministic (alphabetical by ruleFile).

## Requirement 5 — Spread (hauntingAt)
**User Story:** As a user, I want the screen to darken over a wider area the longer a ghost has been neglected.

#### Acceptance Criteria
1. The system SHALL implement the "Spread" formula in product.md exactly (GRACE_DAYS 7, speed possessing 0.022 / zombie 0.017 / wandering 0, spread capped at 1, `final: true` when spread = 1).
2. spread SHALL be monotonically increasing over dates (never decreasing) and within 0~1, and the stage SHALL NOT exceed `maxStage`.
3. WHEN `today` is earlier than `since` THEN `daysNeglected` SHALL be 0.

## Requirement 6 — Exorcism suggestions (exorcise)
**User Story:** As a user, I want to get what to fix to remove a ghost in a form I can copy.

#### Acceptance Criteria
1. For each evidence code, the system SHALL create a `title`, a `diff` (unified diff with `--- a/path`, `+++ b/path` and `@@` headers), a `note`, and `edits` the extension can apply directly (line numbers and new text, null for deletion), following the "Exorcism" rules in product.md. Where automatic application is risky (choosing a new path for dead-path, legacy-hook, legacy-agent (c)), `edits` is left empty.
2. The `legacy-hook` diff SHALL be a new v1 file converted with the tech.md trigger mapping table (`--- /dev/null`, `+++ b/.kiro/hooks/<name>.json`), with empty `edits`. For `legacy-agent` (a)(b): a diff and `edits` (auto-applicable) that add the denied commands found only in `toolsSettings` to the `permissions.rules` deny and remove the `allowedTools`·`toolsSettings` blocks; for (c): empty `edits` and `/upgrade-agent <name>` in `note`.
3. The same input SHALL give the same output.

## Requirement 7 — Snapshot tool (scripts/snapshot.mjs)
**User Story:** As a developer, I want to turn a local git repository (including this one) into snapshot JSON. It is the source of the dogfood sample and the web demo samples.

#### Acceptance Criteria
1. WHEN running `node scripts/snapshot.mjs <repo> <out.json> <name>` THEN the system SHALL write RepoSnapshot JSON with the file list from `git ls-files`, the contents of `.kiro/**` and package.json, and a `git log -1 --format=%cs` date for each `.kiro/**` file (`source: 'local'`; `isDemo: true` if the 4th argument is `--demo`, otherwise `isDemo: false`; `scannedAt`: today).
2. WHEN running `npm run self-scan` THEN the system SHALL snapshot this repository to `src/samples/still-kiroween.json`, and then `scripts/self-scan-summary.ts` (run with vite-node) SHALL scan that JSON with the scanner and print one line per ghost: `file | evidence code | message`. With no ghosts it prints `All clear.`.
3. Uncommitted `.kiro` files use today as their date.

## Requirement 8 — Kiro power distribution (`power/`)
**User Story:** As another Kiro user, I want my agent to know how to notice and fix stale `.kiro` rules even without installing the extension.

#### Acceptance Criteria
1. The system SHALL ship a Kiro power in the Agent Plugins format in the `power/` folder: `power/plugin.json` (required fields `$schema`, `name`, `version`, `description`, `author.name`, `keywords`, plus `repository` and `license: "MIT"`) and `power/skills/exorcise-stale-rules/SKILL.md`.
2. `keywords` SHALL be words users actually type: 5~10 of them, such as steering, stale rules, .kiro cleanup, haunted, exorcise, spec tasks, hooks.
3. SKILL.md SHALL turn the 5 ghost checks and the exorcism rules in product.md into **a review procedure a person can follow by hand** (for each evidence code: how to find it, why it is risky, how to fix it, 1 example). It must be a procedure where an agent reads files and decides without the extension, and it must not require running code.
4. The check criteria (GRACE_DAYS, the trigger mapping table) SHALL match the constants in `src/scanner`. A test checks that the SKILL.md body contains those values.

