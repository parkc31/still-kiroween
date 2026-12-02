import { describe, expect, test } from 'vitest';
import { detectLegacyHook, LEGACY_TRIGGERS } from '../../src/scanner/detect/legacyHook.js';
import { parseHook } from '../../src/scanner/parse/hooks.js';
import { makeSnapshot } from './fixtures.js';

const LEGACY_HOOK_PATH = '.kiro/hooks/legacy.kiro.hook';

describe('detectLegacyHook', () => {
  test('keeps every documented legacy trigger mapping available for migration', () => {
    expect(LEGACY_TRIGGERS).toEqual({
      agentSpawn: 'SessionStart',
      agentStop: 'Stop',
      promptSubmit: 'UserPromptSubmit',
      preToolUse: 'PreToolUse',
      postToolUse: 'PostToolUse',
      fileCreated: 'PostFileCreate',
      fileEdited: 'PostFileSave',
      fileDeleted: 'PostFileDelete',
      preTaskExecution: 'PreTaskExec',
      postTaskExecution: 'PostTaskExec'
    });
  });

  test('reports an enabled legacy hook with its original when line', () => {
    const text = legacyHook({ type: 'agentSpawn' });
    const snapshot = makeSnapshot({ files: { [LEGACY_HOOK_PATH]: text } });
    const rule = parseHook(LEGACY_HOOK_PATH, text);

    expect(rule === null ? [] : detectLegacyHook(rule, snapshot)).toEqual([{
      code: 'legacy-hook',
      message: 'Legacy agentSpawn hook is not read by Kiro IDE 1.0 or CLI V3.',
      line: 3,
      excerpt: '  "when": { "type": "agentSpawn" },'
    }]);
  });

  test('ignores disabled and manually triggered legacy hooks', () => {
    const disabledText = legacyHook({ enabled: false, type: 'postToolUse' });
    const manualText = legacyHook({ type: 'userTriggered' });
    const snapshot = makeSnapshot({
      files: {
        '.kiro/hooks/disabled.kiro.hook': disabledText,
        '.kiro/hooks/manual.kiro.hook': manualText
      }
    });

    const disabled = parseHook('.kiro/hooks/disabled.kiro.hook', disabledText);
    const manual = parseHook('.kiro/hooks/manual.kiro.hook', manualText);

    expect(disabled === null ? [] : detectLegacyHook(disabled, snapshot)).toEqual([]);
    expect(manual === null ? [] : detectLegacyHook(manual, snapshot)).toEqual([]);
  });

  test('does not report malformed hook JSON', () => {
    const text = '{ not valid JSON';
    const snapshot = makeSnapshot({ files: { [LEGACY_HOOK_PATH]: text } });

    expect(parseHook(LEGACY_HOOK_PATH, text)).toBeNull();
    expect(parseHook(LEGACY_HOOK_PATH, text) === null).toBe(true);
    expect(snapshot.files).toContain(LEGACY_HOOK_PATH);
  });
});

function legacyHook(params: { enabled?: boolean; type: string }): string {
  const enabled = params.enabled === false ? 'false' : 'true';
  return [
    '{',
    `  "enabled": ${enabled},`,
    `  "when": { "type": "${params.type}" },`,
    '  "then": { "type": "runCommand", "command": "node scripts/check.mjs" }',
    '}'
  ].join('\n');
}
