import { parse } from 'yaml';

export interface FrontMatter {
  data: Record<string, unknown>;
  body: string;
  bodyStartLine: number;
}

const DELIMITER = /^(---|\.\.\.)\s*\r?$/;

/**
 * Splits an initial YAML front matter block from its Markdown body.
 * Invalid YAML is deliberately treated as absent metadata.
 */
export function splitFrontMatter(text: string): FrontMatter {
  const lines = text.split(/\r?\n/);
  if (!isOpeningDelimiter(lines[0])) {
    return { data: {}, body: text, bodyStartLine: 1 };
  }

  const closingIndex = lines.findIndex((line, index) => index > 0 && DELIMITER.test(line));
  if (closingIndex < 0) {
    return { data: {}, body: text, bodyStartLine: 1 };
  }

  const yamlText = lines.slice(1, closingIndex).join('\n');
  const body = lines.slice(closingIndex + 1).join('\n');
  const data = parseObject(yamlText);

  return {
    data,
    body,
    bodyStartLine: closingIndex + 2
  };
}

function isOpeningDelimiter(line: string | undefined): boolean {
  return line !== undefined && /^---\s*\r?$/.test(line);
}

function parseObject(yamlText: string): Record<string, unknown> {
  try {
    const parsed: unknown = parse(yamlText);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
