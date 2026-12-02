import type { Evidence, RepoSnapshot } from '../../contracts.js';
import { normalizePath } from '../paths.js';
import type { HookRule } from '../parse/hooks.js';

/** Detects v1 hook command actions that reference scripts absent from the snapshot. */
export function detectBrokenHook(rule: HookRule, snapshot: RepoSnapshot): Evidence[] {
  if (rule.format !== 'v1') {
    return [];
  }

  const files = new Set(snapshot.files.map(normalizePath));
  return rule.scriptPaths
    .filter(script => !files.has(normalizePath(script.path)))
    .map(script => ({
      code: 'broken-hook' as const,
      message: `Hook command references missing script \`${script.path}\`.`,
      line: script.line,
      excerpt: truncate(script.excerpt)
    }));
}

function truncate(value: string): string {
  return value.length <= 160 ? value : value.slice(0, 160);
}
