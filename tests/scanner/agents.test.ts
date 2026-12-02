import { describe, expect, test } from 'vitest';
import {
  defaultResourceInheritanceDisabled,
  parseAgentRules,
  parseAgents
} from '../../src/scanner/parse/agents.js';
import { makeSnapshot } from './fixtures.js';

describe('parseAgents', () => {
  test('keeps one agent per id (JSON over Markdown) and ignores prompt subfolders', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/agents/architect.json': JSON.stringify({ name: 'Architect JSON' }),
        '.kiro/agents/architect.md': '---\nname: Architect MD\n---\nPrompt',
        '.kiro/agents/prompts/builder.md': 'You are the builder.',
        '.kiro/agents/builder.json': JSON.stringify({ name: 'Builder' })
      }
    });

    expect(parseAgents(snapshot).map(agent => [agent.id, agent.displayName])).toEqual([
      ['architect', 'Architect JSON'],
      ['builder', 'Builder']
    ]);
  });

  test('reads JSON agents, strips file resource prefixes, and ignores other resources', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/agents/api-dev.json': JSON.stringify({
          name: 'API Developer',
          resources: [
            'file://.kiro/steering/**/*.md',
            'file://src\\api\\**/*.ts',
            'https://example.test/not-a-resource',
            42
          ]
        })
      }
    });

    expect(parseAgents(snapshot)).toEqual([{
      id: 'api-dev',
      displayName: 'API Developer',
      resources: ['.kiro/steering/**/*.md', 'src/api/**/*.ts'],
      isDefault: false
    }]);
  });

  test('uses the JSON file name when the configured name is absent', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/agents/reviewer.json': JSON.stringify({ resources: [] })
      }
    });

    expect(parseAgents(snapshot)).toEqual([{
      id: 'reviewer',
      displayName: 'reviewer',
      resources: [],
      isDefault: false
    }]);
  });

  test('reads markdown agent front matter', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/agents/design.md': [
          '---',
          'name: Design Reviewer',
          'resources:',
          '  - file://.kiro/steering/design.md',
          '  - file://src/**/*.ts',
          '---',
          'Review visual changes.'
        ].join('\n')
      }
    });

    expect(parseAgents(snapshot)).toEqual([{
      id: 'design',
      displayName: 'Design Reviewer',
      resources: ['.kiro/steering/design.md', 'src/**/*.ts'],
      isDefault: false
    }]);
  });

  test('skips malformed JSON agent files without stopping valid agents', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/agents/broken.json': '{ not JSON',
        '.kiro/agents/valid.json': JSON.stringify({ name: 'Valid Agent' })
      }
    });

    expect(parseAgents(snapshot)).toEqual([{
      id: 'valid',
      displayName: 'Valid Agent',
      resources: [],
      isDefault: false
    }]);
  });

  test('returns the default Kiro agent when no valid agent files exist', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/agents/broken.json': '{ invalid'
      }
    });

    expect(parseAgents(snapshot)).toEqual([{
      id: 'kiro',
      displayName: 'Kiro',
      resources: [],
      isDefault: true
    }]);
  });

  test('records legacy agent keys, source lines, and shell permission details', () => {
    const text = [
      '{',
      '  "name": "Tester",',
      '  "toolsSettings": { "shell": { "deniedCommands": ["npm publish.*"] } },',
      '  "allowedTools": ["read", "shell"],',
      '  "permissions": { "rules": [{ "capability": "shell", "effect": "deny", "match": ["git push*"] }] },',
      '  "kiroUpgrade": { "revision": 3 }',
      '}'
    ].join('\n');
    const snapshot = makeSnapshot({ files: { '.kiro/agents/tester.json': text } });

    expect(parseAgentRules(snapshot)).toEqual([{
      kind: 'agent',
      path: '.kiro/agents/tester.json',
      id: 'tester',
      legacyKeys: ['toolsSettings', 'allowedTools'],
      hasPermissions: true,
      hasKiroUpgrade: true,
      topLevelLines: {
        toolsSettings: 3,
        allowedTools: 4,
        permissions: 5,
        kiroUpgrade: 6
      },
      legacyLine: 3,
      deniedCommands: ['npm publish.*'],
      permissionDenyMatches: ['git push*']
    }]);
  });

  test('skips malformed legacy records and reads default-resource inheritance settings', () => {
    const disabledSnapshot = makeSnapshot({
      files: {
        '.kiro/agents/broken.json': '{ broken',
        '.kiro/settings/cli.json': JSON.stringify({ 'chat.disableInheritingDefaultResources': true })
      }
    });
    const malformedSettings = makeSnapshot({
      files: { '.kiro/settings/cli.json': '{ broken' }
    });

    expect(parseAgentRules(disabledSnapshot)).toEqual([]);
    expect(defaultResourceInheritanceDisabled(disabledSnapshot)).toBe(true);
    expect(defaultResourceInheritanceDisabled(malformedSettings)).toBe(false);
  });
});
