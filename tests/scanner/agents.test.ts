import { describe, expect, test } from 'vitest';
import { parseAgents } from '../../src/scanner/parse/agents.js';
import { makeSnapshot } from './fixtures.js';

describe('parseAgents', () => {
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
});
