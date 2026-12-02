import { describe, expect, it } from 'vitest';
import {
  createGitDateResolver,
  type GitExec
} from '../../src/extension/gitDates.js';

function createExec(results: Record<string, string | Error>) {
  const calls: { cwd: string; args: readonly string[] }[] = [];
  const exec: GitExec = (cwd, args) => {
    calls.push({ cwd, args });
    const result = results[args.at(-1) ?? ''];
    if (result instanceof Error) throw result;
    return result ?? '';
  };
  return { calls, exec };
}

describe('createGitDateResolver', () => {
  it('reads the committed date with a non-shell git invocation', () => {
    const { calls, exec } = createExec({
      '.kiro/steering/rules.md': '2026-11-28\n'
    });
    const resolver = createGitDateResolver({
      cwd: '/workspace/project',
      exec,
      fallbackDate: () => '2026-12-01'
    });

    expect(resolver.dateOf('.kiro/steering/rules.md')).toBe('2026-11-28');
    expect(calls).toEqual([{
      cwd: '/workspace/project',
      args: ['log', '-1', '--format=%cs', '--', '.kiro/steering/rules.md']
    }]);
  });

  it('caches each path until that path is invalidated', () => {
    const { calls, exec } = createExec({
      'first.md': '2026-11-20',
      'second.md': '2026-11-21'
    });
    const resolver = createGitDateResolver({
      cwd: '/workspace/project',
      exec,
      fallbackDate: () => null
    });

    expect(resolver.dateOf('first.md')).toBe('2026-11-20');
    expect(resolver.dateOf('first.md')).toBe('2026-11-20');
    expect(resolver.dateOf('second.md')).toBe('2026-11-21');
    expect(calls).toHaveLength(2);

    resolver.invalidate('first.md');
    expect(resolver.dateOf('first.md')).toBe('2026-11-20');
    expect(calls).toHaveLength(3);
  });

  it('falls back to the file date when git has no usable date', () => {
    const fallbackCalls: string[] = [];
    const { exec } = createExec({
      'missing.md': '',
      'invalid.md': 'yesterday',
      'failed.md': new Error('not a git repository')
    });
    const resolver = createGitDateResolver({
      cwd: '/workspace/project',
      exec,
      fallbackDate: (path) => {
        fallbackCalls.push(path);
        return '2026-12-01';
      }
    });

    expect(resolver.dateOf('missing.md')).toBe('2026-12-01');
    expect(resolver.dateOf('invalid.md')).toBe('2026-12-01');
    expect(resolver.dateOf('failed.md')).toBe('2026-12-01');
    expect(fallbackCalls).toEqual(['missing.md', 'invalid.md', 'failed.md']);
  });

  it('returns null when both git and the mtime fallback fail', () => {
    const { exec } = createExec({ 'broken.md': new Error('git failed') });
    const resolver = createGitDateResolver({
      cwd: '/workspace/project',
      exec,
      fallbackDate: () => {
        throw new Error('mtime failed');
      }
    });

    expect(resolver.dateOf('broken.md')).toBeNull();
    expect(resolver.dateOf('broken.md')).toBeNull();
  });

  it('clears all cached paths', () => {
    const { calls, exec } = createExec({ 'rules.md': '2026-11-28' });
    const resolver = createGitDateResolver({
      cwd: '/workspace/project',
      exec,
      fallbackDate: () => null
    });

    resolver.dateOf('rules.md');
    resolver.clear();
    resolver.dateOf('rules.md');

    expect(calls).toHaveLength(2);
  });
});
