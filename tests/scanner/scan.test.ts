import { describe, expect, test } from 'vitest';
import { scan } from '../../src/scanner/index.js';
import { makeSnapshot } from './fixtures.js';

describe('scan', () => {
  test('assembles sorted ghosts, their possession, stages, and healthy rules', () => {
    const snapshot = makeSnapshot({
      scannedAt: '2026-12-02',
      lastModified: { '.kiro/agents/tester.json': '2026-10-01' },
      files: {
        'src/live.ts': '',
        '.kiro/steering/zero.md': frontMatter('fileMatch', '**/*.go', 'Only Go files.'),
        '.kiro/steering/active.md': frontMatter('manual', undefined, 'Read `src/missing.ts`.'),
        '.kiro/steering/healthy.md': frontMatter('manual', undefined, 'Use `src/live.ts`.'),
        '.kiro/hooks/broken.json': v1Hook('node scripts/missing.mjs'),
        '.kiro/hooks/legacy.kiro.hook': JSON.stringify({ when: { type: 'agentStop' } }),
        '.kiro/agents/api-dev.json': JSON.stringify({
          name: 'API Developer',
          resources: ['file://.kiro/steering/active.md'],
          permissions: { rules: [] }
        }),
        '.kiro/agents/clean.json': JSON.stringify({ permissions: { rules: [] } }),
        '.kiro/agents/tester.json': JSON.stringify({
          name: 'Tester',
          toolsSettings: { shell: { deniedCommands: ['npm publish.*'] } }
        })
      }
    });

    const result = scan(snapshot);

    expect(result.repo).toBe('test-repo');
    expect(result.scannedAt).toBe('2026-12-02');
    expect(result.agents.map(agent => agent.id)).toEqual(['api-dev', 'clean', 'tester']);
    expect(result.ghosts.map(ghost => ({
      id: ghost.id,
      kind: ghost.kind,
      maxStage: ghost.maxStage,
      possesses: ghost.possesses,
      since: ghost.since,
      codes: ghost.evidence.map(evidence => evidence.code)
    }))).toEqual([
      {
        id: '.kiro/agents/tester.json',
        kind: 'zombie',
        maxStage: 'suspicious',
        possesses: ['tester'],
        since: '2026-10-01',
        codes: ['legacy-agent']
      },
      {
        id: '.kiro/hooks/broken.json',
        kind: 'wandering',
        maxStage: 'suspicious',
        possesses: [],
        since: '2026-12-02',
        codes: ['broken-hook']
      },
      {
        id: '.kiro/hooks/legacy.kiro.hook',
        kind: 'zombie',
        maxStage: 'scary',
        possesses: [],
        since: '2026-12-02',
        codes: ['legacy-hook']
      },
      {
        id: '.kiro/steering/active.md',
        kind: 'possessing',
        maxStage: 'scary',
        possesses: ['api-dev'],
        since: '2026-12-02',
        codes: ['dead-path']
      },
      {
        id: '.kiro/steering/zero.md',
        kind: 'wandering',
        maxStage: 'suspicious',
        possesses: [],
        since: '2026-12-02',
        codes: ['zero-match']
      }
    ]);
    expect(result.healthyRules).toEqual([
      '.kiro/agents/api-dev.json',
      '.kiro/agents/clean.json',
      '.kiro/steering/healthy.md'
    ]);
  });

  test('chooses possessing scary when one steering rule has multiple evidence types', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/steering/mixed.md': frontMatter('fileMatch', '**/*.go', 'Read `src/missing.ts`.')
      }
    });

    const [ghost] = scan(snapshot).ghosts;

    expect(ghost).toMatchObject({
      id: '.kiro/steering/mixed.md',
      kind: 'possessing',
      maxStage: 'scary',
      possesses: []
    });
    expect(ghost?.evidence.map(evidence => evidence.code)).toEqual(['dead-path', 'zero-match']);
  });
});

function frontMatter(inclusion: string, pattern: string | undefined, body: string): string {
  return [
    '---',
    `inclusion: ${inclusion}`,
    ...(pattern === undefined ? [] : [`fileMatchPattern: "${pattern}"`]),
    '---',
    body
  ].join('\n');
}

function v1Hook(command: string): string {
  return JSON.stringify({
    version: 'v1',
    hooks: [{
      name: 'Lint',
      trigger: 'PostFileSave',
      action: { type: 'command', command }
    }]
  });
}
