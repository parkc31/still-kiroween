import { describe, expect, test } from 'vitest';
import { detectBrokenHook } from '../../src/scanner/detect/brokenHook.js';
import { parseHook } from '../../src/scanner/parse/hooks.js';
import { makeSnapshot } from './fixtures.js';

const HOOK_PATH = '.kiro/hooks/lint-on-save.json';

function detect(text: string, files: Record<string, string> = {}) {
  const rule = parseHook(HOOK_PATH, text);
  if (rule === null) {
    throw new Error('Expected a valid v1 hook fixture.');
  }

  return detectBrokenHook(rule, makeSnapshot({
    files: { [HOOK_PATH]: text, ...files }
  }));
}

describe('detectBrokenHook', () => {
  test('reports each missing script referenced by a v1 command action', () => {
    const text = v1Hook([
      'node scripts/lint.mjs',
      'bash tools/format.sh'
    ]);

    expect(detect(text)).toEqual([
      {
        code: 'broken-hook',
        message: 'Hook command references missing script `scripts/lint.mjs`.',
        line: 9,
        excerpt: '        "command": "node scripts/lint.mjs"'
      },
      {
        code: 'broken-hook',
        message: 'Hook command references missing script `tools/format.sh`.',
        line: 17,
        excerpt: '        "command": "bash tools/format.sh"'
      }
    ]);
  });

  test('accepts existing scripts and ignores template tokens and agent actions', () => {
    const text = JSON.stringify({
      version: 'v1',
      hooks: [
        {
          name: 'save',
          trigger: 'PostFileSave',
          action: { type: 'command', command: 'node scripts/lint.mjs {{filePath}}' }
        },
        {
          name: 'review',
          trigger: 'Stop',
          action: { type: 'agent', prompt: 'Review {{filePath}}' }
        }
      ]
    }, null, 2);

    expect(detect(text, { 'scripts/lint.mjs': '' })).toEqual([]);
  });

  test('only reports v1 hook rules', () => {
    const legacy = {
      enabled: true,
      when: { type: 'postToolUse' },
      then: { type: 'runCommand', command: 'node scripts/missing.mjs' }
    };
    const text = JSON.stringify(legacy, null, 2);
    const rule = parseHook('.kiro/hooks/legacy.kiro.hook', text);

    expect(rule).not.toBeNull();
    expect(rule === null ? [] : detectBrokenHook(rule, makeSnapshot({
      files: { '.kiro/hooks/legacy.kiro.hook': text }
    }))).toEqual([]);
  });

  test('limits excerpts to 160 characters', () => {
    const path = `scripts/${'nested/'.repeat(25)}lint.mjs`;
    const text = v1Hook([`node ${path}`]);
    const evidence = detect(text).at(0);

    expect(evidence).toBeDefined();
    expect(evidence?.excerpt).toHaveLength(160);
  });
});

function v1Hook(commands: string[]): string {
  return JSON.stringify({
    version: 'v1',
    hooks: commands.map((command, index) => ({
      name: `hook-${index}`,
      trigger: 'PostFileSave',
      action: { type: 'command', command }
    }))
  }, null, 2);
}
