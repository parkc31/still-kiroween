import { execFileSync } from 'node:child_process';
import type { ISODate } from '../contracts.js';

const GIT_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type GitExec = (cwd: string, args: readonly string[]) => string;

export interface GitDateResolverOptions {
  cwd: string;
  fallbackDate: (path: string) => ISODate | null | undefined;
  exec?: GitExec;
}

export interface GitDateResolver {
  dateOf(path: string): ISODate | null;
  invalidate(path: string): void;
  clear(): void;
}

function runGit(cwd: string, args: readonly string[]): string {
  return execFileSync('git', [...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  });
}

function isGitDate(value: string): value is ISODate {
  return GIT_DATE_PATTERN.test(value);
}

function readFallback(
  path: string,
  fallbackDate: (path: string) => ISODate | null | undefined
): ISODate | null {
  try {
    return fallbackDate(path) ?? null;
  } catch {
    return null;
  }
}

function readGitDate(
  cwd: string,
  path: string,
  exec: GitExec,
  fallbackDate: (path: string) => ISODate | null | undefined
): ISODate | null {
  try {
    const output = exec(cwd, [
      'log',
      '-1',
      '--format=%cs',
      '--',
      path
    ]).trim();
    return isGitDate(output)
      ? output
      : readFallback(path, fallbackDate);
  } catch {
    return readFallback(path, fallbackDate);
  }
}

export function createGitDateResolver({
  cwd,
  fallbackDate,
  exec = runGit
}: GitDateResolverOptions): GitDateResolver {
  const cache = new Map<string, ISODate | null>();

  const dateOf = (path: string): ISODate | null => {
    if (cache.has(path)) return cache.get(path) ?? null;

    const date = readGitDate(cwd, path, exec, fallbackDate);
    cache.set(path, date);
    return date;
  };

  return {
    dateOf,
    invalidate: (path) => {
      cache.delete(path);
    },
    clear: () => {
      cache.clear();
    }
  };
}
