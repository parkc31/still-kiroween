import { describe, expect, it } from 'vitest';
import type { RepoSnapshot } from '../../src/contracts.js';
import { createExtensionEngine } from '../../src/extension/engine.js';
import { fakeScan } from '../../src/extension/fakes.js';
import {
  MAX_WORKSPACE_FILES,
  buildWorkspaceSnapshot
} from '../../src/extension/workspaceSnapshot.js';

describe('buildWorkspaceSnapshot', () => {
  it('creates a workspace snapshot with selected contents and dates', () => {
    const contents: Record<string, string> = {
      '.kiro/steering/rules.md': 'always',
      'package.json': '{}',
      'src/main.ts': 'export {}'
    };
    const dated: string[] = [];

    const result = buildWorkspaceSnapshot({
      fileList: [
        './src/main.ts',
        '.kiro/steering/rules.md',
        'package.json',
        '.gitignore',
        'node_modules/ignored.js',
        'dist/bundle.js'
      ],
      readFile: (path) => contents[path] ?? null,
      dateOf: (path) => {
        dated.push(path);
        return '2026-11-28';
      },
      today: '2026-12-01',
      name: 'workspace-demo'
    });

    expect(result).toEqual({
      name: 'workspace-demo',
      source: 'workspace',
      isDemo: false,
      scannedAt: '2026-12-01',
      files: ['.kiro/steering/rules.md', 'package.json', 'src/main.ts'],
      contents: {
        '.kiro/steering/rules.md': 'always',
        'package.json': '{}'
      },
      lastModified: { '.kiro/steering/rules.md': '2026-11-28' }
    });
    expect(dated).toEqual(['.kiro/steering/rules.md']);
  });

  it('deduplicates, normalizes, sorts, and caps file paths', () => {
    const files = Array.from({ length: MAX_WORKSPACE_FILES + 2 }, (_, index) =>
      `src/${String(MAX_WORKSPACE_FILES + 2 - index).padStart(5, '0')}.ts`
    );

    const result = buildWorkspaceSnapshot({
      fileList: [...files, './src/20002.ts', 'src\\20001.ts'],
      readFile: () => null,
      dateOf: () => undefined,
      today: '2026-12-01'
    });

    expect(result.files).toHaveLength(MAX_WORKSPACE_FILES);
    expect(result.files).toEqual([...result.files].sort());
    expect(new Set(result.files).size).toBe(MAX_WORKSPACE_FILES);
    expect(result.files.every((path) => !path.includes('\\'))).toBe(true);
  });

  it('does not mutate the input file list', () => {
    const fileList = ['src/z.ts', './src/a.ts'];
    const original = [...fileList];

    buildWorkspaceSnapshot({
      fileList,
      readFile: () => null,
      dateOf: () => null,
      today: '2026-12-01'
    });

    expect(fileList).toEqual(original);
  });
});

describe('extension engine boundary', () => {
  const snapshot: RepoSnapshot = {
    name: 'test',
    source: 'workspace',
    isDemo: false,
    scannedAt: '2026-12-01',
    files: ['.kiro/agents/tester.json', '.kiro/steering/rules.md'],
    contents: {},
    lastModified: {}
  };

  it('uses the fake scan until integration replaces the engine', () => {
    const result = createExtensionEngine().scan(snapshot);

    expect(result.ghosts).toEqual([]);
    expect(result.agents).toEqual([{
      id: 'tester',
      displayName: 'tester',
      resources: [],
      isDefault: false
    }]);
    expect(result.healthyRules).toEqual([
      '.kiro/agents/tester.json',
      '.kiro/steering/rules.md'
    ]);
  });

  it('accepts an injected scan function', () => {
    const injectedResult = fakeScan(snapshot);
    const scan = () => injectedResult;
    const engine = createExtensionEngine(scan);

    expect(engine.scan(snapshot)).toBe(injectedResult);
  });
});
