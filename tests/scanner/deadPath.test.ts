import { describe, expect, test } from 'vitest';
import { detectDeadPaths } from '../../src/scanner/detect/deadPath.js';
import { parseSteering } from '../../src/scanner/parse/steering.js';
import { makeSnapshot } from './fixtures.js';

function detect(body: string, files: Record<string, string> = {}) {
  const rule = parseSteering('.kiro/steering/references.md', body);
  return detectDeadPaths(rule, makeSnapshot({
    files: { '.kiro/steering/references.md': body, ...files }
  }));
}

describe('detectDeadPaths', () => {
  test('reports missing inline, markdown, and file references with source evidence', () => {
    const body = [
      'Read `src/missing.ts`.',
      'See [the guide](docs/absent.md).',
      'Open #[[file:config/not-found.json]].'
    ].join('\n');

    expect(detect(body)).toEqual([
      {
        code: 'dead-path',
        message: 'Referenced path `src/missing.ts` does not exist.',
        line: 1,
        excerpt: 'Read `src/missing.ts`.'
      },
      {
        code: 'dead-path',
        message: 'Referenced path `docs/absent.md` does not exist.',
        line: 2,
        excerpt: 'See [the guide](docs/absent.md).'
      },
      {
        code: 'dead-path',
        message: 'Referenced path `config/not-found.json` does not exist.',
        line: 3,
        excerpt: 'Open #[[file:config/not-found.json]].'
      }
    ]);
  });

  test('does not report existing files or directory prefixes', () => {
    const body = [
      'Read `src/live.ts` and `docs/`.',
      'See [config](config).'
    ].join('\n');

    expect(detect(body, {
      'src/live.ts': '',
      'docs/guide.md': '',
      'config/settings.json': ''
    })).toEqual([]);
  });

  test('resolves parent-relative paths from the steering directory', () => {
    const body = 'Read `../shared/rules.md`.';

    expect(detect(body, { '.kiro/shared/rules.md': '' })).toEqual([]);
  });

  test('ignores fenced commands, URLs, globs, absolute paths, and bare tokens', () => {
    const body = [
      '```sh',
      'npm run `scripts/not-a-reference.ts`',
      '```',
      'Read `https://example.com/rules.md`, `src/*.ts`, `/etc/rules.md`, and `README`.',
      'Use `git status` and `npm test`.'
    ].join('\n');

    expect(detect(body)).toEqual([]);
  });

  test('limits excerpts to 160 characters while preserving the evidence line', () => {
    const body = `${'x'.repeat(150)} \`src/missing.ts\` ${'y'.repeat(20)}`;
    const evidence = detect(body).at(0);

    expect(evidence).toBeDefined();
    if (!evidence) throw new Error('Expected dead-path evidence.');
    expect(evidence.line).toBe(1);
    expect(evidence.excerpt).toHaveLength(160);
    expect(evidence.excerpt).toBe(body.slice(0, 160));
  });
});
