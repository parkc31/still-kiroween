import { describe, expect, test } from 'vitest';
import {
  detectLegacyAgent,
  legacyAgentMaxStage,
  toPermissionGlob
} from '../../src/scanner/detect/legacyAgent.js';
import { parseAgentRules } from '../../src/scanner/parse/agents.js';
import { makeSnapshot } from './fixtures.js';

const AGENT_PATH = '.kiro/agents/tester.json';

describe('detectLegacyAgent', () => {
  test('reports each deny command that was not migrated to permissions as scary', () => {
    const text = JSON.stringify({
      name: 'Tester',
      toolsSettings: { shell: { deniedCommands: ['git push.*', 'npm publish.*'] } },
      allowedTools: ['read', 'shell'],
      permissions: {
        rules: [{ capability: 'shell', effect: 'deny', match: ['git push*'] }]
      },
      kiroUpgrade: { revision: 3, fingerprint: 'abc', source: 'v2' }
    }, null, 2);
    const snapshot = makeSnapshot({ files: { [AGENT_PATH]: text } });
    const rule = onlyAgentRule(snapshot);

    expect(detectLegacyAgent(rule, snapshot)).toEqual([{
      code: 'legacy-agent',
      message: 'toolsSettings denies `npm publish.*`, but Kiro only reads permissions — this command is allowed.',
      line: 7,
      excerpt: '        "npm publish.*"'
    }]);
    expect(legacyAgentMaxStage(rule)).toBe('scary');
  });

  test('reports migrated legacy fields as suspicious when permission denies agree', () => {
    const text = JSON.stringify({
      toolsSettings: { shell: { deniedCommands: ['git push.*'] } },
      allowedTools: ['read'],
      permissions: {
        rules: [{ capability: 'shell', effect: 'deny', match: ['git push*'] }]
      },
      kiroUpgrade: { revision: 3 }
    }, null, 2);
    const snapshot = makeSnapshot({ files: { [AGENT_PATH]: text } });
    const rule = onlyAgentRule(snapshot);

    expect(detectLegacyAgent(rule, snapshot)).toEqual([{
      code: 'legacy-agent',
      message: 'toolsSettings/allowedTools are no longer read; edit permissions instead.',
      line: 2,
      excerpt: '  "toolsSettings": {'
    }]);
    expect(legacyAgentMaxStage(rule)).toBe('suspicious');
  });

  test('asks for review after the next automatic upgrade when permissions are absent', () => {
    const text = JSON.stringify({
      name: 'Unconverted',
      allowedTools: ['read', 'shell'],
      kiroUpgrade: { revision: 2 }
    }, null, 2);
    const snapshot = makeSnapshot({ files: { [AGENT_PATH]: text } });
    const rule = onlyAgentRule(snapshot);

    expect(detectLegacyAgent(rule, snapshot)).toEqual([{
      code: 'legacy-agent',
      message: 'Kiro will rewrite this profile on its next load; review the generated permissions.',
      line: 3,
      excerpt: '  "allowedTools": ['
    }]);
    expect(legacyAgentMaxStage(rule)).toBe('suspicious');
  });

  test('does not report current agent profiles and converts only a terminal dot-star', () => {
    const snapshot = makeSnapshot({
      files: {
        [AGENT_PATH]: JSON.stringify({ permissions: { rules: [] } })
      }
    });
    const rule = onlyAgentRule(snapshot);

    expect(detectLegacyAgent(rule, snapshot)).toEqual([]);
    expect(toPermissionGlob('git push.*')).toBe('git push*');
    expect(toPermissionGlob('echo .* value')).toBe('echo .* value');
  });
});

function onlyAgentRule(snapshot: ReturnType<typeof makeSnapshot>) {
  const rules = parseAgentRules(snapshot);
  expect(rules).toHaveLength(1);
  return rules[0]!;
}
