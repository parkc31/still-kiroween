import type { Evidence, ExorciseFn, Exorcism, Ghost, RepoSnapshot } from '../contracts.js';
import { LEGACY_TRIGGERS } from './detect/legacyHook.js';
import { toPermissionGlob } from './detect/legacyAgent.js';

interface LineChange {
  line: number;
  newText: string | null;
}

interface JsonRecord {
  [key: string]: unknown;
}

/** Builds a deterministic, evidence-specific repair proposal without modifying its inputs. */
export const exorcise: ExorciseFn = (ghost, snapshot) => {
  const evidence = primaryEvidence(ghost);
  if (evidence === undefined) {
    return emptyExorcism(ghost, 'No repair is available because this ghost has no evidence.');
  }

  switch (evidence.code) {
    case 'dead-path':
      return removeSourceLine(ghost, snapshot, evidence, 'Remove stale path reference',
        'Pick the new path or delete this line.');
    case 'legacy-hook':
      return migrateLegacyHook(ghost, snapshot);
    case 'legacy-agent':
      return migrateLegacyAgent(ghost, snapshot);
    case 'zero-match':
      return repairZeroMatch(ghost, snapshot, evidence);
    case 'broken-hook':
      return removeSourceLine(ghost, snapshot, evidence, 'Restore missing hook script',
        'Restore the missing script or update this command to a valid path.');
  }
};

function primaryEvidence(ghost: Ghost): Evidence | undefined {
  const priority: Record<Evidence['code'], number> = {
    'dead-path': 0,
    'legacy-agent': 1,
    'legacy-hook': 2,
    'zero-match': 3,
    'broken-hook': 4
  };
  return [...ghost.evidence].sort((left, right) => {
    const priorityOrder = priority[left.code] - priority[right.code];
    if (priorityOrder !== 0) {
      return priorityOrder;
    }
    return (left.line ?? Number.MAX_SAFE_INTEGER) - (right.line ?? Number.MAX_SAFE_INTEGER);
  })[0];
}

function removeSourceLine(
  ghost: Ghost,
  snapshot: RepoSnapshot,
  evidence: Evidence,
  title: string,
  note: string
): Exorcism {
  const source = sourceLines(snapshot, ghost.ruleFile);
  const line = evidenceLine(evidence, source);
  return {
    ghostId: ghost.id,
    title,
    diff: deleteLineDiff(ghost.ruleFile, source, line),
    note,
    edits: []
  };
}

function migrateLegacyHook(ghost: Ghost, snapshot: RepoSnapshot): Exorcism {
  const source = snapshot.contents[ghost.ruleFile];
  const legacy = parseJsonRecord(source);
  const targetPath = hookTargetPath(ghost.ruleFile);
  const migration = legacy === null ? null : toV1Hook(legacy, ghost.ruleFile);

  if (migration === null) {
    return {
      ghostId: ghost.id,
      title: 'Migrate legacy hook',
      diff: '',
      note: 'Use the Agent Hooks panel upgrade badge to migrate this hook after checking its trigger.',
      edits: []
    };
  }

  const targetLines = JSON.stringify(migration, null, 2).split('\n');
  const patternNote = legacy !== null && hasPatterns(legacy) ? ' Check the regex before enabling the migrated hook.' : '';
  return {
    ghostId: ghost.id,
    title: 'Migrate legacy hook',
    diff: newFileDiff(targetPath, targetLines),
    note: `Review the generated v1 hook or use the Agent Hooks panel upgrade badge.${patternNote}`,
    edits: []
  };
}

function migrateLegacyAgent(ghost: Ghost, snapshot: RepoSnapshot): Exorcism {
  const source = snapshot.contents[ghost.ruleFile];
  const agent = parseJsonRecord(source);
  if (agent === null || !Object.hasOwn(agent, 'permissions')) {
    const name = agentName(agent, ghost.ruleFile);
    return {
      ghostId: ghost.id,
      title: 'Upgrade legacy agent profile',
      diff: '',
      note: `Run /upgrade-agent ${name} or let Kiro upgrade this profile on its next load, then review the generated permissions.`,
      edits: []
    };
  }

  const upgraded = migrateAgentPermissions(agent);
  const originalLines = sourceLines(snapshot, ghost.ruleFile);
  const replacement = JSON.stringify(upgraded, null, 2);
  return {
    ghostId: ghost.id,
    title: 'Migrate legacy agent permissions',
    diff: replacementDiff(ghost.ruleFile, originalLines, replacement.split('\n')),
    note: 'Moved legacy shell deny rules into permissions and removed fields Kiro no longer reads.',
    edits: replaceWholeJsonFile(ghost.ruleFile, originalLines, JSON.stringify(upgraded))
  };
}

function repairZeroMatch(ghost: Ghost, snapshot: RepoSnapshot, evidence: Evidence): Exorcism {
  const source = sourceLines(snapshot, ghost.ruleFile);
  const inclusionLine = findLine(source, /^\s*inclusion\s*:\s*fileMatch\b/);
  const patternLine = evidenceLine(evidence, source);
  const changes = uniqueChanges([
    ...(inclusionLine === undefined ? [] : [{ line: inclusionLine, newText: 'inclusion: always' }]),
    ...(lineContains(source, patternLine, 'fileMatchPattern:') ? [{ line: patternLine, newText: null }] : [])
  ]);

  return {
    ghostId: ghost.id,
    title: 'Remove inactive file match',
    diff: changesDiff(ghost.ruleFile, source, changes),
    note: 'The rule will load always. Replace it with a live pattern if it should stay scoped.',
    edits: changes.map(change => ({ file: ghost.ruleFile, ...change }))
  };
}

function toV1Hook(legacy: JsonRecord, sourcePath: string): JsonRecord | null {
  const when = asRecord(legacy.when);
  const then = asRecord(legacy.then);
  const trigger = typeof when?.type === 'string' ? LEGACY_TRIGGERS[when.type as keyof typeof LEGACY_TRIGGERS] : undefined;
  const action = toV1Action(then);
  if (trigger === undefined || action === null) {
    return null;
  }

  const patterns = stringArray(when?.patterns);
  const matcher = patterns.length === 0 ? undefined : patterns.map(globToRegex).join('|');
  const hook: JsonRecord = {
    name: stringOr(legacy.name, hookName(sourcePath)),
    trigger,
    ...(matcher === undefined ? {} : { matcher }),
    action
  };
  return { version: 'v1', hooks: [hook] };
}

function toV1Action(then: JsonRecord | null): JsonRecord | null {
  if (then?.type === 'runCommand' && typeof then.command === 'string') {
    return { type: 'command', command: then.command };
  }
  if (then?.type === 'askAgent' && typeof then.prompt === 'string') {
    return { type: 'agent', prompt: then.prompt };
  }
  return null;
}

function migrateAgentPermissions(agent: JsonRecord): JsonRecord {
  const permissions = asRecord(agent.permissions) ?? {};
  const existingRules = Array.isArray(permissions.rules) ? permissions.rules : [];
  const existingMatches = shellDenyMatches(existingRules);
  const additions = deniedCommands(agent)
    .map(toPermissionGlob)
    .filter((command, index, commands) => !existingMatches.has(command) && commands.indexOf(command) === index)
    .map(command => ({ capability: 'shell', match: [command], effect: 'deny' }));
  const nextPermissions = { ...permissions, rules: [...existingRules, ...additions] };

  return Object.fromEntries(Object.entries(agent)
    .filter(([key]) => key !== 'toolsSettings' && key !== 'allowedTools')
    .map(([key, value]) => [key, key === 'permissions' ? nextPermissions : value]));
}

function deniedCommands(agent: JsonRecord): string[] {
  const shell = asRecord(asRecord(agent.toolsSettings)?.shell);
  return stringArray(shell?.deniedCommands);
}

function shellDenyMatches(rules: unknown[]): Set<string> {
  return new Set(rules.flatMap(rule => {
    const value = asRecord(rule);
    return value?.capability === 'shell' && value.effect === 'deny' ? stringArray(value.match) : [];
  }));
}

function replaceWholeJsonFile(file: string, lines: string[], replacement: string): Exorcism['edits'] {
  if (lines.length === 0) {
    return [];
  }
  return [
    { file, line: 1, newText: replacement },
    ...lines.slice(1).map((_, index) => ({ file, line: index + 2, newText: null }))
  ];
}

function deleteLineDiff(file: string, lines: string[], line: number): string {
  const text = lineAt(lines, line);
  return `--- a/${file}\n+++ b/${file}\n@@ -${line},1 +${line},0 @@\n-${text}`;
}

function newFileDiff(file: string, lines: string[]): string {
  return `--- /dev/null\n+++ b/${file}\n@@ -0,0 +1,${lines.length} @@\n${lines.map(line => `+${line}`).join('\n')}`;
}

function replacementDiff(file: string, before: string[], after: string[]): string {
  return `--- a/${file}\n+++ b/${file}\n@@ -1,${before.length} +1,${after.length} @@\n${before.map(line => `-${line}`).join('\n')}\n${after.map(line => `+${line}`).join('\n')}`;
}

function changesDiff(file: string, lines: string[], changes: LineChange[]): string {
  if (changes.length === 0) {
    return '';
  }
  return changes.map(change => {
    const before = lineAt(lines, change.line);
    const afterCount = change.newText === null ? 0 : 1;
    const header = `--- a/${file}\n+++ b/${file}\n@@ -${change.line},1 +${change.line},${afterCount} @@\n-${before}`;
    return change.newText === null ? header : `${header}\n+${change.newText}`;
  }).join('\n');
}

function emptyExorcism(ghost: Ghost, note: string): Exorcism {
  return { ghostId: ghost.id, title: 'Review ghost evidence', diff: '', note, edits: [] };
}

function sourceLines(snapshot: RepoSnapshot, file: string): string[] {
  return (snapshot.contents[file] ?? '').split(/\r?\n/);
}

function evidenceLine(evidence: Evidence, lines: string[]): number {
  if (evidence.line !== undefined && evidence.line >= 1 && evidence.line <= lines.length) {
    return evidence.line;
  }
  const excerptIndex = lines.findIndex(line => line.includes(evidence.excerpt));
  return excerptIndex >= 0 ? excerptIndex + 1 : 1;
}

function findLine(lines: string[], matcher: RegExp): number | undefined {
  const index = lines.findIndex(line => matcher.test(line));
  return index < 0 ? undefined : index + 1;
}

function lineContains(lines: string[], line: number, text: string): boolean {
  return lineAt(lines, line).includes(text);
}

function lineAt(lines: string[], line: number): string {
  return lines[line - 1] ?? '';
}

function uniqueChanges(changes: LineChange[]): LineChange[] {
  return changes.filter((change, index) => changes.findIndex(item => item.line === change.line) === index)
    .sort((left, right) => left.line - right.line);
}

function hookTargetPath(path: string): string {
  return `${path.slice(0, -'.kiro.hook'.length)}.json`;
}

function hookName(path: string): string {
  const file = path.slice(path.lastIndexOf('/') + 1);
  return file.replace(/\.kiro\.hook$/, '');
}

function agentName(agent: JsonRecord | null, path: string): string {
  return stringOr(agent?.name, path.slice(path.lastIndexOf('/') + 1).replace(/\.json$/, ''));
}

function hasPatterns(legacy: JsonRecord): boolean {
  return stringArray(asRecord(legacy.when)?.patterns).length > 0;
}

function parseJsonRecord(source: string | undefined): JsonRecord | null {
  if (source === undefined) {
    return null;
  }
  try {
    return asRecord(JSON.parse(source));
  } catch {
    return null;
  }
}

function asRecord(value: unknown): JsonRecord | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as JsonRecord : null;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function globToRegex(pattern: string): string {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  return `^${escaped
    .replace(/\*\*\//g, '\u0000')
    .replace(/\*\*/g, '\u0001')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/\u0000/g, '(?:.*/)?')
    .replace(/\u0001/g, '.*')}$`;
}
