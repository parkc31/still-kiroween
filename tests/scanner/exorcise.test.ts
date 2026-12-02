import { describe, expect, test } from 'vitest';
import type { Evidence, Ghost } from '../../src/contracts.js';
import { exorcise } from '../../src/scanner/exorcise.js';
import { makeSnapshot } from './fixtures.js';

function ghost(ruleFile: string, evidence: Evidence): Ghost {
  return {
    id: ruleFile,
    ruleFile,
    kind: evidence.code === 'dead-path' ? 'possessing' : 'zombie',
    evidence: [evidence],
    maxStage: 'scary',
    possesses: [],
    since: '2026-01-01'
  };
}

describe('exorcise', () => {
  test('offers a non-automatic deletion diff for a dead path', () => {
    const path = '.kiro/steering/code-style.md';
    const text = 'Read `src/legacy/helpers.ts`.';
    const snapshot = makeSnapshot({ files: { [path]: text } });

    expect(exorcise(ghost(path, {
      code: 'dead-path', message: 'missing', line: 1, excerpt: text
    }), snapshot)).toEqual({
      ghostId: path,
      title: 'Remove stale path reference',
      diff: `--- a/${path}\n+++ b/${path}\n@@ -1,1 +1,0 @@\n-${text}`,
      note: 'Pick the new path or delete this line.',
      edits: []
    });
  });

  test('migrates a legacy hook into a v1 file diff without an unsafe edit', () => {
    const path = '.kiro/hooks/lint.kiro.hook';
    const text = JSON.stringify({
      name: 'Lint on save',
      when: { type: 'fileEdited', patterns: ['src/**/*.ts'] },
      then: { type: 'runCommand', command: 'node scripts/lint.mjs' }
    }, null, 2);
    const result = exorcise(ghost(path, {
      code: 'legacy-hook', message: 'legacy', line: 3, excerpt: 'when'
    }), makeSnapshot({ files: { [path]: text } }));

    expect(result.diff).toContain('--- /dev/null\n+++ b/.kiro/hooks/lint.json');
    expect(result.diff).toContain('"trigger": "PostFileSave"');
    expect(result.diff).toContain('"matcher": "^src/(?:.*/)?[^/]*\\\\.ts$"');
    expect(result.diff).toContain('"type": "command"');
    expect(result.note).toContain('Agent Hooks panel upgrade badge');
    expect(result.note).toContain('Check the regex');
    expect(result.edits).toEqual([]);
  });

  test('moves unmigrated shell denies into permissions and creates applicable edits', () => {
    const path = '.kiro/agents/tester.json';
    const text = JSON.stringify({
      name: 'Tester',
      toolsSettings: { shell: { deniedCommands: ['npm publish.*'] } },
      allowedTools: ['read', 'shell'],
      permissions: { rules: [{ capability: 'shell', effect: 'deny', match: ['git push*'] }] },
      kiroUpgrade: { revision: 3 }
    }, null, 2);
    const snapshot = makeSnapshot({ files: { [path]: text } });
    const result = exorcise(ghost(path, {
      code: 'legacy-agent', message: 'legacy', line: 4, excerpt: 'npm publish.*'
    }), snapshot);

    expect(result.diff).toContain(`--- a/${path}\n+++ b/${path}\n@@`);
    expect(result.diff).toContain('"npm publish*"');
    expect(result.diff).not.toContain('+  "toolsSettings"');
    expect(result.edits.length).toBeGreaterThan(1);
    expect(JSON.parse(applyEdits(text, result.edits))).toEqual({
      name: 'Tester',
      permissions: {
        rules: [
          { capability: 'shell', effect: 'deny', match: ['git push*'] },
          { capability: 'shell', match: ['npm publish*'], effect: 'deny' }
        ]
      },
      kiroUpgrade: { revision: 3 }
    });
  });

  test('requires a Kiro upgrade instead of editing agents without permissions', () => {
    const path = '.kiro/agents/old.json';
    const text = JSON.stringify({ allowedTools: ['read'] }, null, 2);
    const result = exorcise(ghost(path, {
      code: 'legacy-agent', message: 'legacy', line: 2, excerpt: 'allowedTools'
    }), makeSnapshot({ files: { [path]: text } }));

    expect(result.diff).toBe('');
    expect(result.note).toContain('/upgrade-agent old');
    expect(result.edits).toEqual([]);
  });

  test('turns an inactive fileMatch rule into an always rule and removes its pattern', () => {
    const path = '.kiro/steering/api.md';
    const text = ['---', 'inclusion: fileMatch', 'fileMatchPattern: src/api/**', '---', 'Use APIs.'].join('\n');
    const result = exorcise(ghost(path, {
      code: 'zero-match', message: 'inactive', line: 3, excerpt: 'fileMatchPattern: src/api/**'
    }), makeSnapshot({ files: { [path]: text } }));

    expect(result.edits).toEqual([
      { file: path, line: 2, newText: 'inclusion: always' },
      { file: path, line: 3, newText: null }
    ]);
    expect(result.diff).toContain('@@ -2,1 +2,1 @@');
    expect(result.diff).toContain('@@ -3,1 +3,0 @@');
  });

  test('keeps broken hook repairs manual because a missing script has no safe replacement', () => {
    const path = '.kiro/hooks/lint.json';
    const text = '{\n  "command": "node scripts/lint.mjs"\n}';
    const result = exorcise(ghost(path, {
      code: 'broken-hook', message: 'missing', line: 2, excerpt: 'scripts/lint.mjs'
    }), makeSnapshot({ files: { [path]: text } }));

    expect(result.title).toBe('Restore missing hook script');
    expect(result.diff).toContain('-  "command": "node scripts/lint.mjs"');
    expect(result.edits).toEqual([]);
  });

  test('returns the same proposal for the same inputs', () => {
    const path = '.kiro/steering/rule.md';
    const input = ghost(path, { code: 'dead-path', message: 'missing', line: 1, excerpt: 'Read `old.ts`.' });
    const snapshot = makeSnapshot({ files: { [path]: 'Read `old.ts`.' } });

    expect(exorcise(input, snapshot)).toEqual(exorcise(input, snapshot));
  });
});

function applyEdits(text: string, edits: Array<{ line: number; newText: string | null }>): string {
  return [...edits]
    .sort((left, right) => right.line - left.line)
    .reduce((lines, edit) => {
      const index = edit.line - 1;
      return edit.newText === null
        ? [...lines.slice(0, index), ...lines.slice(index + 1)]
        : [...lines.slice(0, index), edit.newText, ...lines.slice(index + 1)];
    }, text.split('\n'))
    .join('\n');
}
