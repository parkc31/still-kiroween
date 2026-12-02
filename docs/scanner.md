# Ghost scanner

The ghost scanner is a pure TypeScript engine for inspecting a `RepoSnapshot` of a Kiro workspace. Its public API is exported from `src/scanner/index.ts`:

```ts
import { exorcise, hauntingAt, scan } from './src/scanner/index.js';

const result = scan(snapshot);
const haunting = hauntingAt(result.ghosts[0], snapshot.scannedAt);
const repair = exorcise(result.ghosts[0], snapshot);
```

`scan` returns deterministic agents, ghosts, and healthy rule files. `hauntingAt` calculates a deterministic stage for a supplied date. `exorcise` returns a reviewable repair proposal and only includes automatic edits when the change is safe.

## What the scanner detects

The scanner reports only rules that still exist but no longer work as intended:

| Evidence code | Rule condition | Ghost kind | Repair direction |
| --- | --- | --- | --- |
| `dead-path` | A steering reference points to a missing relative path. | possessing | Remove the stale line after choosing a valid replacement. |
| `legacy-hook` | An enabled pre-1.0 `.kiro.hook` is not `userTriggered`. | zombie | Migrate it to a v1 JSON hook and review the trigger and matcher. |
| `legacy-agent` | A JSON agent still has `toolsSettings` or `allowedTools`. | zombie | Move shell denies into `permissions.rules` and remove legacy fields. |
| `zero-match` | A `fileMatch` steering rule matches no repository files. | wandering | Restore a live pattern or make the rule load always. |
| `broken-hook` | A v1 command hook names a script that is absent from the snapshot. | wandering | Restore the script or update the command path. |

No age-only or semantic-conflict checks are performed. An `enabled: false` legacy hook is not a ghost.

## Haunting stages

A rule has a seven-day grace period. After that, possessing ghosts spread by `0.022` each day and zombie ghosts by `0.017`, capped at `1`. Wandering ghosts do not spread: they become suspicious after the grace period. The supplied snapshot and date fully determine the result.

## Examples

### Missing steering reference

A steering file contains `Read \`src/retired-client.ts\`.` but the snapshot has no matching file. `scan` reports a `dead-path` ghost. `exorcise` returns a deletion diff and asks the reviewer to select a replacement path before editing.

### Legacy agent deny rule

An agent contains `toolsSettings.shell.deniedCommands: ["npm publish.*"]`, while its `permissions.rules` lacks `npm publish*`. `scan` reports a scary `legacy-agent` ghost because current Kiro versions read `permissions` instead. `exorcise` proposes adding the deny to `permissions.rules` and removing the obsolete fields.

### Dormant file-match rule

A steering rule has `inclusion: fileMatch` and `fileMatchPattern: "src/api/**"`, but the snapshot has no file under `src/api`. `scan` reports a `zero-match` ghost. `exorcise` changes the inclusion to `always` and removes the inactive pattern; a reviewer can instead replace it with a live pattern.
