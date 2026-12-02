import { normalizePath } from '../paths.js';

export type HookFormat = 'legacy' | 'v1';

export interface ScriptPath {
  path: string;
  line: number;
  excerpt: string;
}

export interface HookRule {
  kind: 'hook';
  path: string;
  format: HookFormat;
  enabled: boolean;
  triggers: string[];
  whenLine?: number;
  scriptPaths: ScriptPath[];
}

const SCRIPT_EXTENSION = /\.(?:sh|mjs|js|ts|py)$/;

/** Parses a legacy or v1 hook file, returning null for invalid JSON or unknown files. */
export function parseHook(path: string, text: string): HookRule | null {
  const format = hookFormat(path);
  if (format === null) {
    return null;
  }

  const parsed = parseJson(text);
  if (parsed === null) {
    return null;
  }

  return format === 'legacy'
    ? parseLegacyHook(path, text, parsed)
    : parseV1Hook(path, text, parsed);
}

function hookFormat(path: string): HookFormat | null {
  if (!path.startsWith('.kiro/hooks/')) {
    return null;
  }

  if (path.endsWith('.kiro.hook')) {
    return 'legacy';
  }

  return path.endsWith('.json') ? 'v1' : null;
}

function parseLegacyHook(path: string, text: string, value: Record<string, unknown>): HookRule {
  const when = asRecord(value.when);
  const trigger = stringValue(when?.type);
  const command = stringValue(asRecord(value.then)?.command);

  return {
    kind: 'hook',
    path: normalizePath(path),
    format: 'legacy',
    enabled: value.enabled !== false,
    triggers: trigger === null ? [] : [trigger],
    whenLine: findKeyLine(text, 'when'),
    scriptPaths: command === null ? [] : extractScriptPaths(command, text)
  };
}

function parseV1Hook(path: string, text: string, value: Record<string, unknown>): HookRule | null {
  if (value.version !== 'v1') {
    return null;
  }

  const hooks = Array.isArray(value.hooks) ? value.hooks : [];
  const entries = hooks.flatMap(hook => parseV1Entry(hook, text));

  return {
    kind: 'hook',
    path: normalizePath(path),
    format: 'v1',
    enabled: value.enabled !== false,
    triggers: entries.flatMap(entry => entry.trigger === null ? [] : [entry.trigger]),
    scriptPaths: entries.flatMap(entry => entry.scriptPaths)
  };
}

function parseV1Entry(value: unknown, text: string): { trigger: string | null; scriptPaths: ScriptPath[] }[] {
  const hook = asRecord(value);
  if (hook === null) {
    return [];
  }

  const action = asRecord(hook.action);
  const command = action?.type === 'command' ? stringValue(action.command) : null;
  return [{
    trigger: stringValue(hook.trigger),
    scriptPaths: command === null ? [] : extractScriptPaths(command, text)
  }];
}

function extractScriptPaths(command: string, text: string): ScriptPath[] {
  return command
    .split(/\s+/)
    .map(cleanToken)
    .filter((token): token is string => token !== null)
    .filter(token => SCRIPT_EXTENSION.test(token))
    .map(path => ({
      path: normalizePath(path),
      line: findTokenLine(text, path),
      excerpt: lineAt(text, findTokenLine(text, path))
    }));
}

function cleanToken(token: string): string | null {
  const cleaned = token.replace(/^["']+|["',;)]*$/g, '');
  if (cleaned.length === 0 || cleaned.includes('{{') || cleaned.includes('}}')) {
    return null;
  }

  return cleaned;
}

function findTokenLine(text: string, path: string): number {
  const lines = text.split(/\r?\n/);
  const index = lines.findIndex(line => line.includes(path));
  return index < 0 ? 1 : index + 1;
}

function findKeyLine(text: string, key: string): number | undefined {
  const index = text.split(/\r?\n/).findIndex(line => new RegExp(`"${key}"\\s*:`).test(line));
  return index < 0 ? undefined : index + 1;
}

function lineAt(text: string, line: number): string {
  return text.split(/\r?\n/)[line - 1] ?? '';
}

function parseJson(text: string): Record<string, unknown> | null {
  try {
    return asRecord(JSON.parse(text));
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}
