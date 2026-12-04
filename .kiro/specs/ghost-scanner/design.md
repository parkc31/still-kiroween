# Design — ghost-scanner (spec A)

## File structure (owned by spec A)
```
src/scanner/
├── index.ts            # public API: scan, hauntingAt, exorcise, constants such as GRACE_DAYS
├── paths.ts            # normalizePath, isRuleFile, globMatchAny(picomatch, dot: true)
├── snapshot.ts         # normalizeSnapshot(s), buildSnapshot({...readFile}) — both return new objects
├── dates.ts            # daysBetween(a, b) — whole days in UTC
├── frontmatter.ts      # splitFrontMatter(text) → { data, body, bodyStartLine }
├── parse/
│   ├── steering.ts     # parseSteering(path, text) → SteeringRule
│   ├── agents.ts       # parseAgents(snapshot) → AgentInfo[]
│   ├── hooks.ts        # parseHook(path, text) → HookRule
│   └── (no tasks.ts — after the 2026-11-27 check change, spec task lists are not checked)
├── detect/
│   ├── deadPath.ts
│   ├── manifestConflict.ts
│   ├── staleTasks.ts
│   ├── zeroMatch.ts
│   └── brokenHook.ts
├── possession.ts       # resolvePossession(rules, agents, files) → Map<ruleFile, agentId[]>
├── haunting.ts         # hauntingAt
└── exorcise.ts         # exorcise
scripts/snapshot.mjs     # Requirement 7 (plain Node, no dependencies: child_process + fs)
scripts/self-scan-summary.ts  # run with vite-node: reads the JSON, runs scan(), prints a ghost summary
tests/scanner/*.test.ts
tests/scanner/fixtures.ts   # test snapshot builder makeSnapshot({...})
```

## Internal types (scanner-only, not in contracts)
```ts
type Inclusion = 'always' | 'fileMatch' | 'manual' | 'auto';
interface SteeringRule { kind: 'steering'; path: string; inclusion: Inclusion; patterns: string[]; body: string; bodyStartLine: number; }
interface HookRule { kind: 'hook'; path: string; format: 'legacy' | 'v1'; enabled: boolean; triggers: string[]; whenLine?: number;
  scriptPaths: { path: string; line: number; excerpt: string }[]; }
interface AgentRule { kind: 'agent'; path: string; id: string; legacyKeys: ('toolsSettings' | 'allowedTools')[]; hasPermissions: boolean; legacyLine?: number; }
type Rule = SteeringRule | HookRule | AgentRule;  // agents are rules too, because of the legacy-agent check
type Detector = (rule: Rule, snap: NormalizedSnapshot) => Evidence[];
```

## Check details
- **dead-path token extraction**: skip fenced code blocks (```) in the body. Inline backticks `` `x` `` that contain `/` or end in `.extension`, `[t](relative-path)`, `#[[file:path]]`. Excluded: `http(s)://`, `*`, `{`, anything with spaces, starting with `/`, starting with `~`, and commands like `npm `·`git `. A trailing `/` means a directory → it exists if any entry in `files` starts with that prefix.
- Paths are relative to the repository root. If a path starts with a path relative to `.kiro/steering/` (`../`), resolve it from the steering folder.
- **legacy-hook**: move the tech.md trigger mapping table into a constant (`LEGACY_TRIGGERS`). Skip on `JSON.parse` failure. line = the line where `"when"` appears.
- **legacy-agent**: look at JSON only (`.md` profiles are out of scope). line = for (a), the line with the mismatched command; otherwise the first line with the `toolsSettings` or `allowedTools` key. The regex→glob conversion is only `s.replace(/\.\*$/, '*')` (the same rule as measured on 3.6.2). If the same agent has any (a), that ghost's maxStage is scary, otherwise suspicious. Still build this agent's `AgentInfo` (the character stays at its desk).
- **zero-match**: picomatch, `{ dot: true }`. If a pattern contains no `/`, also allow basename matching (like `matchBase`: check once more with a `**/` prefix) — this imitates how Kiro's `*.ts` matches files in subfolders.
- **broken-hook**: for each hook in a v1 file whose `action.type === 'command'`, split the `command` string on spaces and find tokens with a script extension (`.sh .mjs .js .ts .py`). Both `bash x.sh` and `node scripts/a.mjs`. Skip `{{...}}` tokens.

## Possession algorithm
1. agents = parseAgents(snapshot); if empty, the default `kiro`.
2. For each ghost: wandering or legacy-hook → []. legacy-agent → [that agent's id].
3. Steering ghost: agents whose resources glob matches ruleFile ∪ (for always steering, the default agent + every custom agent unless `chat.disableInheritingDefaultResources` in `.kiro/settings/cli.json` is true) ∪ (for fileMatch with a matching file, the default agent). `ScanResult` has no field to expose whether inheritance was assumed, so the panel decides whether to show "assumes default steering inheritance" by whether the snapshot has `.kiro/settings/cli.json`.
4. `possesses` is sorted alphabetically.

## Spread
```ts
const SPEED = { possessing: 0.022, zombie: 0.017, wandering: 0 };
spread = days <= GRACE ? 0 : Math.min(1, (days - GRACE) * SPEED[kind]);  // round to the fourth decimal place
final = spread >= 1;
```
Stages follow product.md (spread 0 → cute, < 0.3 → suspicious, otherwise scary, capped at maxStage).

## Exorcism diff format
```
--- a/.kiro/steering/code-style.md
+++ b/.kiro/steering/code-style.md
@@ -2,1 +2,0 @@
-Shared helpers live in `src/legacy/helpers.ts`.
```
Line numbers count the whole file (including front matter). dead-path shows the line only as `-`, with "Pick the new path or delete this line." in `note`.

## Test strategy
- Positive and negative example tests for each check (makeSnapshot in fixtures.ts).
- property-based (fast-check), `tests/scanner/properties.test.ts`:
  - P1 determinism: for any snapshot, running `scan(s)` twice gives deep-equal results.
  - P2 monotonicity: for any ghost and dates d1 ≤ d2 → spread(d1) ≤ spread(d2).
  - P3 bounds: stage never exceeds maxStage, 0 ≤ spread ≤ 1, final ⇔ spread = 1.
  - P4 adding files is safe: adding a file that matches a fileMatch pattern to `files` removes that rule's zero-match evidence.
  - P5 immutability: scan does not change the input snapshot (structuredClone comparison).
- The random snapshot generators (arbitraries) live in tests/scanner/arbitraries.ts.

## Kiro power (`power/`, Requirement 8)
- The format follows kiro.dev/docs/powers/create (checked 2026-11). `plugin.json` example:
```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "still-kiroween",
  "version": "1.0.0",
  "description": "Spot Kiro rules that look alive but no longer work (dead paths, pre-1.0 hooks, pre-V3 agents, zero-match steering) and exorcise them.",
  "author": { "name": "Park Chan" },
  "keywords": ["stale steering", "kiro cleanup", "haunted rules", "exorcise", "migrate hooks", "upgrade-agent", "steering drift"],
  "repository": "https://github.com/<owner>/still-kiroween",
  "license": "MIT"
}
```
- Leave `<owner>` in `repository` as is (the human fills it in at push time).
- `SKILL.md` uses the Agent Skills format: YAML front matter at the top with `name` and `description` (one sentence on when to use it); the body is in English.
- The human tests it in the Kiro IDE Powers panel → Add Custom Power → Import power from a folder, picking `power/` (not an agent task).

