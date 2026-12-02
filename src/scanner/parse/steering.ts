import { normalizePath } from '../paths.js';
import { splitFrontMatter } from '../frontmatter.js';

export type Inclusion = 'always' | 'fileMatch' | 'manual' | 'auto';

export interface SteeringRule {
  kind: 'steering';
  path: string;
  inclusion: Inclusion;
  patterns: string[];
  body: string;
  bodyStartLine: number;
}

const INCLUSIONS: ReadonlySet<string> = new Set(['always', 'fileMatch', 'manual', 'auto']);

/** Parses one steering file without allowing malformed metadata to escape. */
export function parseSteering(path: string, text: string): SteeringRule {
  const frontMatter = splitFrontMatter(text);
  const inclusion = parseInclusion(frontMatter.data.inclusion);
  const patterns = inclusion === 'fileMatch'
    ? parsePatterns(frontMatter.data.fileMatchPattern)
    : [];

  return {
    kind: 'steering',
    path: normalizePath(path),
    inclusion,
    patterns,
    body: frontMatter.body,
    bodyStartLine: frontMatter.bodyStartLine
  };
}

function parseInclusion(value: unknown): Inclusion {
  return typeof value === 'string' && INCLUSIONS.has(value)
    ? value as Inclusion
    : 'always';
}

function parsePatterns(value: unknown): string[] {
  if (typeof value === 'string') {
    return splitPatterns(value);
  }

  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap(item => typeof item === 'string' ? splitPatterns(item) : []);
}

function splitPatterns(value: string): string[] {
  return value
    .split(',')
    .map(pattern => pattern.trim())
    .filter(pattern => pattern.length > 0);
}
