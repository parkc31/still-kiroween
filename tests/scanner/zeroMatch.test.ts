import { describe, expect, test } from 'vitest';
import { detectZeroMatch } from '../../src/scanner/detect/zeroMatch.js';
import { parseSteering } from '../../src/scanner/parse/steering.js';
import { makeSnapshot } from './fixtures.js';

const RULE_PATH = '.kiro/steering/api-style.md';

function detect(text: string, files: Record<string, string> = {}) {
  const rule = parseSteering(RULE_PATH, text);
  return detectZeroMatch(rule, makeSnapshot({
    files: { [RULE_PATH]: text, ...files }
  }));
}

describe('detectZeroMatch', () => {
  test('reports a fileMatch rule when none of its patterns match a file', () => {
    const text = [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern: src/api/**, routes/*.ts',
      '---',
      'Follow API conventions.'
    ].join('\n');

    expect(detect(text, { 'src/web/app.ts': '' })).toEqual([{
      code: 'zero-match',
      message: 'fileMatch patterns match no files, so this steering rule never loads.',
      line: 3,
      excerpt: 'fileMatchPattern: src/api/**, routes/*.ts'
    }]);
  });

  test('accepts direct globs and basename-style patterns in nested directories', () => {
    const direct = [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern: src/api/**',
      '---'
    ].join('\n');
    const basename = [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern: "*.ts"',
      '---'
    ].join('\n');

    expect(detect(direct, { 'src/api/users/index.ts': '' })).toEqual([]);
    expect(detect(basename, { 'src/features/users/index.ts': '' })).toEqual([]);
  });

  test('does not report non-fileMatch rules and reports fileMatch rules without patterns', () => {
    const always = ['---', 'inclusion: always', '---'].join('\n');
    const noPatterns = ['---', 'inclusion: fileMatch', '---'].join('\n');

    expect(detect(always)).toEqual([]);
    expect(detect(noPatterns)).toEqual([{
      code: 'zero-match',
      message: 'fileMatch patterns match no files, so this steering rule never loads.',
      line: 2,
      excerpt: 'inclusion: fileMatch'
    }]);
  });

  test('limits source excerpts to 160 characters', () => {
    const pattern = `src/${'very-long-directory/'.repeat(12)}*.ts`;
    const text = ['---', 'inclusion: fileMatch', `fileMatchPattern: ${pattern}`, '---'].join('\n');
    const evidence = detect(text).at(0);

    expect(evidence).toBeDefined();
    expect(evidence?.excerpt).toHaveLength(160);
  });
});
