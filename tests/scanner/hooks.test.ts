import { describe, expect, test } from 'vitest';
import { parseHook } from '../../src/scanner/parse/hooks.js';

describe('parseHook', () => {
  test('parses an enabled legacy hook with its trigger and script path', () => {
    const text = [
      '{',
      '  "enabled": true,',
      '  "when": { "type": "agentSpawn", "patterns": ["**/*.ts"] },',
      '  "then": { "type": "runCommand", "command": "bash scripts/check.sh" }',
      '}'
    ].join('\n');

    expect(parseHook('.kiro/hooks/check.kiro.hook', text)).toEqual({
      kind: 'hook',
      path: '.kiro/hooks/check.kiro.hook',
      format: 'legacy',
      enabled: true,
      triggers: ['agentSpawn'],
      whenLine: 3,
      scriptPaths: [{ path: 'scripts/check.sh', line: 4, excerpt: '  "then": { "type": "runCommand", "command": "bash scripts/check.sh" }' }]
    });
  });

  test('keeps disabled and user-triggered legacy hooks parseable for callers', () => {
    const disabled = parseHook('.kiro/hooks/disabled.kiro.hook', JSON.stringify({
      enabled: false,
      when: { type: 'postToolUse' },
      then: { type: 'runCommand', command: 'node ./scripts/a.mjs' }
    }));
    const manual = parseHook('.kiro/hooks/manual.kiro.hook', JSON.stringify({
      when: { type: 'userTriggered' },
      then: { type: 'askAgent', prompt: 'Review this.' }
    }));

    expect(disabled?.enabled).toBe(false);
    expect(disabled?.triggers).toEqual(['postToolUse']);
    expect(disabled?.scriptPaths[0]?.path).toBe('scripts/a.mjs');
    expect(manual?.enabled).toBe(true);
    expect(manual?.triggers).toEqual(['userTriggered']);
    expect(manual?.scriptPaths).toEqual([]);
  });

  test('parses v1 command hooks and ignores agent actions and template tokens', () => {
    const text = JSON.stringify({
      version: 'v1',
      hooks: [
        { name: 'save', trigger: 'PostFileSave', action: { type: 'command', command: 'node scripts/lint.mjs {{filePath}}' } },
        { name: 'review', trigger: 'Stop', action: { type: 'agent', prompt: 'Review work.' } },
        { name: 'test', trigger: 'PreToolUse', action: { type: 'command', command: 'python "tools/check.py"' } }
      ]
    }, null, 2);

    expect(parseHook('.kiro/hooks/v1.json', text)).toMatchObject({
      kind: 'hook',
      format: 'v1',
      enabled: true,
      triggers: ['PostFileSave', 'Stop', 'PreToolUse'],
      scriptPaths: [
        { path: 'scripts/lint.mjs' },
        { path: 'tools/check.py' }
      ]
    });
  });

  test('returns null for malformed JSON, non-v1 JSON, and unsupported paths', () => {
    expect(parseHook('.kiro/hooks/broken.kiro.hook', '{ not JSON')).toBeNull();
    expect(parseHook('.kiro/hooks/unknown.json', JSON.stringify({ version: 'v2' }))).toBeNull();
    expect(parseHook('.kiro/steering/rule.json', '{}')).toBeNull();
  });
});
