import type { Evidence, RepoSnapshot } from '../../contracts.js';
import { globMatchAny } from '../paths.js';
import type { SteeringRule } from '../parse/steering.js';

const ZERO_MATCH_MESSAGE = 'fileMatch patterns match no files, so this steering rule never loads.';

/** Detects fileMatch steering rules whose patterns cannot load for any repository file. */
export function detectZeroMatch(rule: SteeringRule, snapshot: RepoSnapshot): Evidence[] {
  if (rule.inclusion !== 'fileMatch' || matchesAnyFile(rule.patterns, snapshot.files)) {
    return [];
  }

  const source = snapshot.contents[rule.path];
  const evidenceLine = findEvidenceLine(source);
  return [{
    code: 'zero-match',
    message: ZERO_MATCH_MESSAGE,
    ...(evidenceLine === undefined ? {} : { line: evidenceLine.line }),
    excerpt: evidenceLine?.excerpt ?? 'fileMatch'
  }];
}

function matchesAnyFile(patterns: string[], files: string[]): boolean {
  return files.some(file => globMatchAny(file, patterns));
}

function findEvidenceLine(text: string | undefined): { line: number; excerpt: string } | undefined {
  if (text === undefined) {
    return undefined;
  }

  const lines = text.split(/\r?\n/);
  const index = lines.findIndex(line => /fileMatchPattern\s*:/.test(line));
  const fallbackIndex = lines.findIndex(line => /inclusion\s*:\s*fileMatch\b/.test(line));
  const sourceIndex = index >= 0 ? index : fallbackIndex;
  if (sourceIndex < 0) {
    return undefined;
  }

  return {
    line: sourceIndex + 1,
    excerpt: truncate(lines[sourceIndex] ?? '')
  };
}

function truncate(value: string): string {
  return value.length <= 160 ? value : value.slice(0, 160);
}
