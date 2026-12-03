import type { Evidence, RepoSnapshot } from '../../contracts.js';
import { normalizePath } from '../paths.js';
import type { SteeringRule } from '../parse/steering.js';

interface Reference {
  path: string;
  line: number;
  excerpt: string;
}

/** Finds steering references whose repository-relative targets do not exist. */
export function detectDeadPaths(rule: SteeringRule, snapshot: RepoSnapshot): Evidence[] {
  const files = new Set(snapshot.files.map(normalizePath));

  return extractReferences(rule)
    .filter(reference => !referenceExists(resolveReference(rule.path, reference.path), files))
    .map(reference => ({
      code: 'dead-path' as const,
      message: `Referenced path \`${reference.path}\` does not exist.`,
      line: reference.line,
      excerpt: reference.excerpt
    }));
}

function extractReferences(rule: SteeringRule): Reference[] {
  const lines = rule.body.split('\n');
  let inCodeBlock = false;
  let references: Reference[] = [];

  for (const [index, line] of lines.entries()) {
    if (/^\s*```/.test(line)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (!inCodeBlock) {
      references = [...references, ...referencesInLine(line, rule.bodyStartLine + index)];
    }
  }

  return references;
}

function referencesInLine(line: string, lineNumber: number): Reference[] {
  const candidates = [
    ...collectMatches(line, /`([^`]+)`/g).filter(isInlinePathCandidate),
    ...collectMatches(line, /\[[^\]]*\]\(([^)\n]+)\)/g).filter(isRelativePathCandidate),
    ...collectMatches(line, /#\[\[file:([^\]]+)\]\]/g).filter(isRelativePathCandidate)
  ];

  return candidates.map(path => ({ path, line: lineNumber, excerpt: truncateExcerpt(line) }));
}

function collectMatches(line: string, matcher: RegExp): string[] {
  let matches: string[] = [];
  let match = matcher.exec(line);

  while (match) {
    const candidate = match[1];
    if (candidate !== undefined) {
      matches = [...matches, candidate];
    }
    match = matcher.exec(line);
  }

  return matches;
}

/** Build output folders are generated, not committed, so a reference to them is not a dead path. */
const GENERATED_ROOT = /^(dist|build|out|coverage|node_modules)(-[\w-]+)?\/?$/i;

function isRelativePathCandidate(value: string): boolean {
  const path = value.trim();
  return path === value
    && path.length > 0
    && !/\s/.test(path)
    && !/^[a-z][a-z0-9+.-]*:/i.test(path)
    && !/[*{}<>]/.test(path)
    && !path.startsWith('/')
    && !path.startsWith('~')
    && !path.startsWith('@')
    && !GENERATED_ROOT.test(path.split('/')[0] ?? '')
    && (path.includes('/') || /\.[a-z0-9]+\/?$/i.test(path));
}

/**
 * Inline code is often an identifier (`console.log`, `when.type`) or a bare file
 * name with no folder. Only a folder path ending in a file extension or `/` is
 * clear enough to count as evidence.
 */
function isInlinePathCandidate(value: string): boolean {
  if (!isRelativePathCandidate(value) || !/[a-z0-9]/i.test(value)) return false;
  const segments = value.split('/');
  const last = segments.at(-1) ?? '';
  return segments.length > 1
    && segments.slice(0, -1).every(segment => segment.length > 0)
    && (last === '' || /^[^.]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9]{0,5}$/i.test(last) || /^\.[a-z][\w.-]*\.[a-z0-9]+$/i.test(last));
}

function resolveReference(rulePath: string, reference: string): string {
  if (!reference.startsWith('../')) return normalizePath(reference);

  return [...rulePath.split('/').slice(0, -1), ...reference.split('/')]
    .reduce<string[]>((resolved, part) => {
      if (part === '' || part === '.') return resolved;
      if (part === '..') return resolved.slice(0, -1);
      return [...resolved, part];
    }, [])
    .join('/');
}

function referenceExists(path: string, files: ReadonlySet<string>): boolean {
  if (files.has(path)) return true;

  const directoryPrefix = path.endsWith('/') ? path : `${path}/`;
  return [...files].some(file => file.startsWith(directoryPrefix));
}

function truncateExcerpt(line: string): string {
  return line.length <= 160 ? line : line.slice(0, 160);
}
