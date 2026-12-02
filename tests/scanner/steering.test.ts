import { describe, expect, test } from 'vitest';
import { splitFrontMatter } from '../../src/scanner/frontmatter.js';
import { parseSteering } from '../../src/scanner/parse/steering.js';

describe('splitFrontMatter', () => {
  test('returns the body and its original line number', () => {
    const result = splitFrontMatter('---\ninclusion: always\n---\nFollow this rule.');

    expect(result).toEqual({
      data: { inclusion: 'always' },
      body: 'Follow this rule.',
      bodyStartLine: 4
    });
  });

  test('keeps content without initial front matter intact', () => {
    expect(splitFrontMatter('Follow this rule.')).toEqual({
      data: {},
      body: 'Follow this rule.',
      bodyStartLine: 1
    });
  });
});

describe('parseSteering', () => {
  test('defaults missing inclusion metadata to always', () => {
    const rule = parseSteering('.kiro\\steering//rule.md', 'A rule without metadata.');

    expect(rule).toMatchObject({
      kind: 'steering',
      path: '.kiro/steering/rule.md',
      inclusion: 'always',
      patterns: [],
      body: 'A rule without metadata.',
      bodyStartLine: 1
    });
  });

  test('reads comma-separated file match patterns', () => {
    const rule = parseSteering('.kiro/steering/types.md', [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern: "*.ts, src/**/*.tsx,  tests/**/*.ts "',
      '---',
      'Use strict types.'
    ].join('\n'));

    expect(rule).toMatchObject({
      inclusion: 'fileMatch',
      patterns: ['*.ts', 'src/**/*.tsx', 'tests/**/*.ts'],
      body: 'Use strict types.',
      bodyStartLine: 5
    });
  });

  test('reads string patterns from a YAML array', () => {
    const rule = parseSteering('.kiro/steering/web.md', [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern:',
      '  - "src/**/*.ts, src/**/*.tsx"',
      '  - docs/**/*.md',
      '  - 42',
      '---',
      'Web guidance.'
    ].join('\n'));

    expect(rule.patterns).toEqual(['src/**/*.ts', 'src/**/*.tsx', 'docs/**/*.md']);
  });

  test('falls back to always when YAML is malformed', () => {
    const rule = parseSteering('.kiro/steering/broken.md', [
      '---',
      'inclusion: [fileMatch',
      'fileMatchPattern: "src/**/*.ts"',
      '---',
      'Broken metadata does not stop the rule.'
    ].join('\n'));

    expect(rule).toMatchObject({
      inclusion: 'always',
      patterns: [],
      body: 'Broken metadata does not stop the rule.',
      bodyStartLine: 5
    });
  });

  test('falls back to always for unsupported inclusion values', () => {
    const rule = parseSteering('.kiro/steering/unknown.md', [
      '---',
      'inclusion: custom',
      'fileMatchPattern: src/**/*.ts',
      '---',
      'Rule body.'
    ].join('\n'));

    expect(rule.inclusion).toBe('always');
    expect(rule.patterns).toEqual([]);
  });
});
