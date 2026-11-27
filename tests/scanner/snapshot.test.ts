/**
 * snapshot.ts 테스트.
 */
import { describe, it, expect } from 'vitest';
import { normalizeSnapshot, buildSnapshot } from '../../src/scanner/snapshot.js';
import type { RepoSnapshot } from '../../src/contracts.js';

describe('normalizeSnapshot', () => {
  it('normalizes file paths', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['./src/index.ts', 'src\\lib\\helper.ts'],
      contents: {},
      lastModified: {}
    };
    
    const result = normalizeSnapshot(input);
    expect(result.files).toEqual(['src/index.ts', 'src/lib/helper.ts']);
  });

  it('adds files from contents to files list', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['src/index.ts'],
      contents: { '.kiro/steering/test.md': '# test' },
      lastModified: {}
    };
    
    const result = normalizeSnapshot(input);
    expect(result.files).toContain('.kiro/steering/test.md');
    expect(result.files).toContain('src/index.ts');
  });

  it('normalizes contents keys', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: [],
      contents: { './src/index.ts': 'export {}' },
      lastModified: {}
    };
    
    const result = normalizeSnapshot(input);
    expect(result.contents['src/index.ts']).toBe('export {}');
    expect(result.contents['./src/index.ts']).toBeUndefined();
  });

  it('fills missing .kiro file dates with scannedAt', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['.kiro/steering/test.md', 'src/index.ts'],
      contents: {},
      lastModified: {}
    };
    
    const result = normalizeSnapshot(input);
    expect(result.lastModified['.kiro/steering/test.md']).toBe('2024-01-01');
    expect(result.lastModified['src/index.ts']).toBeUndefined();
  });

  it('preserves existing lastModified dates', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['.kiro/steering/test.md'],
      contents: {},
      lastModified: { '.kiro/steering/test.md': '2023-12-01' }
    };
    
    const result = normalizeSnapshot(input);
    expect(result.lastModified['.kiro/steering/test.md']).toBe('2023-12-01');
  });

  it('does not mutate input', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['./src/index.ts'],
      contents: {},
      lastModified: {}
    };
    
    const originalFiles = [...input.files];
    normalizeSnapshot(input);
    expect(input.files).toEqual(originalFiles);
  });

  it('removes duplicate files', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['src/index.ts', './src/index.ts'],
      contents: {},
      lastModified: {}
    };
    
    const result = normalizeSnapshot(input);
    expect(result.files.filter(f => f === 'src/index.ts')).toHaveLength(1);
  });

  it('sorts files', () => {
    const input: RepoSnapshot = {
      name: 'test',
      source: 'sample',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['z.ts', 'a.ts', 'm.ts'],
      contents: {},
      lastModified: {}
    };
    
    const result = normalizeSnapshot(input);
    expect(result.files).toEqual(['a.ts', 'm.ts', 'z.ts']);
  });
});

describe('buildSnapshot', () => {
  it('builds snapshot from files', () => {
    const files: Record<string, string> = {
      'src/index.ts': 'export {}',
      '.kiro/steering/test.md': '# test',
      'package.json': '{}'
    };
    
    const result = buildSnapshot({
      name: 'test-repo',
      source: 'local',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: Object.keys(files),
      readFile: (path) => files[path] || null
    });
    
    expect(result.name).toBe('test-repo');
    expect(result.files).toContain('src/index.ts');
    expect(result.contents['.kiro/steering/test.md']).toBe('# test');
    expect(result.contents['package.json']).toBe('{}');
  });

  it('only reads .kiro and package.json', () => {
    const files: Record<string, string> = {
      'src/index.ts': 'export {}',
      '.kiro/steering/test.md': '# test'
    };
    
    const result = buildSnapshot({
      name: 'test-repo',
      source: 'local',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: Object.keys(files),
      readFile: (path) => files[path] || null
    });
    
    expect(result.contents['.kiro/steering/test.md']).toBe('# test');
    expect(result.contents['src/index.ts']).toBeUndefined();
  });

  it('handles readFile returning null', () => {
    const result = buildSnapshot({
      name: 'test-repo',
      source: 'local',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['.kiro/steering/test.md'],
      readFile: () => null
    });
    
    expect(result.contents['.kiro/steering/test.md']).toBeUndefined();
  });

  it('applies normalization', () => {
    const files: Record<string, string> = {
      './.kiro/steering/test.md': '# test'
    };
    
    const result = buildSnapshot({
      name: 'test-repo',
      source: 'local',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: Object.keys(files),
      readFile: (path) => files[path] || null
    });
    
    expect(result.files).toContain('.kiro/steering/test.md');
    expect(result.contents['.kiro/steering/test.md']).toBe('# test');
  });

  it('uses provided lastModified', () => {
    const result = buildSnapshot({
      name: 'test-repo',
      source: 'local',
      isDemo: false,
      scannedAt: '2024-01-01',
      files: ['.kiro/steering/test.md'],
      readFile: () => '# test',
      lastModified: { '.kiro/steering/test.md': '2023-12-01' }
    });
    
    expect(result.lastModified['.kiro/steering/test.md']).toBe('2023-12-01');
  });
});
