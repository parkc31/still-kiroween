/**
 * paths.ts 테스트.
 */
import { describe, it, expect } from 'vitest';
import { normalizePath, isRuleFile, globMatchAny, pathExists } from '../../src/scanner/paths.js';
import { makeSnapshot } from './fixtures.js';

describe('normalizePath', () => {
  it('converts backslashes to forward slashes', () => {
    expect(normalizePath('a\\b\\c')).toBe('a/b/c');
  });

  it('removes leading ./', () => {
    expect(normalizePath('./src/index.ts')).toBe('src/index.ts');
    expect(normalizePath('././src/index.ts')).toBe('src/index.ts');
  });

  it('removes duplicate slashes', () => {
    expect(normalizePath('a//b///c')).toBe('a/b/c');
  });

  it('handles mixed issues', () => {
    expect(normalizePath('.\\src\\\\index.ts')).toBe('src/index.ts');
  });

  it('leaves clean paths unchanged', () => {
    expect(normalizePath('src/index.ts')).toBe('src/index.ts');
  });
});

describe('isRuleFile', () => {
  it('recognizes .kiro/steering files', () => {
    expect(isRuleFile('.kiro/steering/code-style.md')).toBe(true);
  });

  it('recognizes .kiro/hooks files', () => {
    expect(isRuleFile('.kiro/hooks/pre-commit.json')).toBe(true);
  });

  it('recognizes .kiro/agents files', () => {
    expect(isRuleFile('.kiro/agents/scanner-dev.json')).toBe(true);
  });

  it('rejects non-rule files', () => {
    expect(isRuleFile('src/index.ts')).toBe(false);
    expect(isRuleFile('.kiro/specs/ghost-scanner/tasks.md')).toBe(false);
  });
});

describe('globMatchAny', () => {
  it('matches exact path', () => {
    expect(globMatchAny('src/index.ts', ['src/index.ts'])).toBe(true);
  });

  it('matches glob pattern', () => {
    expect(globMatchAny('src/index.ts', ['src/**/*.ts'])).toBe(true);
    expect(globMatchAny('src/index.ts', ['**/*.ts'])).toBe(true);
  });

  it('matches basename pattern', () => {
    // 패턴에 슬래시가 없으면 basename 매칭
    expect(globMatchAny('src/deep/file.ts', ['*.ts'])).toBe(true);
    expect(globMatchAny('a/b/c/d.txt', ['d.txt'])).toBe(true);
  });

  it('matches dot files', () => {
    expect(globMatchAny('.kiro/steering/test.md', ['.kiro/**/*.md'])).toBe(true);
  });

  it('returns false when no patterns', () => {
    expect(globMatchAny('any/path', [])).toBe(false);
  });

  it('returns false when no match', () => {
    expect(globMatchAny('src/index.ts', ['**/*.js'])).toBe(false);
  });

  it('matches if any pattern matches', () => {
    expect(globMatchAny('src/index.ts', ['**/*.js', '**/*.ts'])).toBe(true);
  });
});

describe('pathExists', () => {
  const snapshot = makeSnapshot({
    files: {
      'src/index.ts': 'export {}',
      'src/lib/helper.ts': 'export {}',
      '.kiro/steering/code-style.md': '# test'
    }
  });

  it('returns true for existing files', () => {
    expect(pathExists('src/index.ts', snapshot)).toBe(true);
  });

  it('returns false for non-existing files', () => {
    expect(pathExists('src/missing.ts', snapshot)).toBe(false);
  });

  it('returns true for directory prefix', () => {
    expect(pathExists('src/', snapshot)).toBe(true);
    expect(pathExists('.kiro/steering/', snapshot)).toBe(true);
  });

  it('returns true for directory without trailing slash', () => {
    expect(pathExists('src', snapshot)).toBe(true);
    expect(pathExists('src/lib', snapshot)).toBe(true);
  });

  it('returns false for non-existing directory', () => {
    expect(pathExists('missing/', snapshot)).toBe(false);
    expect(pathExists('missing', snapshot)).toBe(false);
  });

  it('normalizes path before checking', () => {
    expect(pathExists('./src/index.ts', snapshot)).toBe(true);
    expect(pathExists('src\\index.ts', snapshot)).toBe(true);
  });
});
