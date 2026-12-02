import type { AgentInfo, RepoSnapshot } from '../../contracts.js';
import { splitFrontMatter } from '../frontmatter.js';
import { normalizePath } from '../paths.js';

const AGENTS_DIRECTORY = '.kiro/agents/';
const FILE_RESOURCE_PREFIX = 'file://';
const CLI_SETTINGS_PATH = '.kiro/settings/cli.json';

export interface AgentTopLevelLines {
  toolsSettings?: number;
  allowedTools?: number;
  permissions?: number;
  kiroUpgrade?: number;
}

export interface AgentRule {
  kind: 'agent';
  path: string;
  id: string;
  legacyKeys: Array<'toolsSettings' | 'allowedTools'>;
  hasPermissions: boolean;
  hasKiroUpgrade: boolean;
  topLevelLines: AgentTopLevelLines;
  legacyLine?: number;
  deniedCommands: string[];
  permissionDenyMatches: string[];
}

/** Parses configured Kiro agents, or returns Kiro's default agent when none are valid. */
export function parseAgents(snapshot: RepoSnapshot): AgentInfo[] {
  const agents = uniqueById(agentFiles(snapshot)
    .flatMap(({ path, text }) => parseAgentInfo(path, text)));

  return agents.length > 0 ? agents : [defaultAgent()];
}

/** Records JSON agent fields required to detect pre-V3 agent profiles. */
export function parseAgentRules(snapshot: RepoSnapshot): AgentRule[] {
  return agentFiles(snapshot)
    .filter(({ path }) => path.endsWith('.json'))
    .flatMap(({ path, text }) => parseAgentRule(path, text));
}

/** Reads the setting that disables inherited default steering resources. */
export function defaultResourceInheritanceDisabled(snapshot: RepoSnapshot): boolean {
  const text = snapshot.contents[CLI_SETTINGS_PATH];
  if (text === undefined) {
    return false;
  }

  try {
    const settings = asRecord(JSON.parse(text));
    return settings?.['chat.disableInheritingDefaultResources'] === true;
  } catch {
    return false;
  }
}

function agentFiles(snapshot: RepoSnapshot): Array<{ path: string; text: string }> {
  return snapshot.files
    .filter(isAgentPath)
    .sort()
    .flatMap(path => {
      const text = snapshot.contents[path];
      return text === undefined ? [] : [{ path, text }];
    });
}

/** Agent profiles are direct children of `.kiro/agents/`; subfolders such as `prompts/` hold prompt text, not agents. */
function isAgentPath(path: string): boolean {
  if (!path.startsWith(AGENTS_DIRECTORY)) return false;
  const name = path.slice(AGENTS_DIRECTORY.length);
  return !name.includes('/') && (name.endsWith('.json') || name.endsWith('.md'));
}

/** One character per agent id. Files are sorted, so `name.json` wins over `name.md`. */
function uniqueById(agents: readonly AgentInfo[]): AgentInfo[] {
  return agents.filter((agent, index) => agents.findIndex(other => other.id === agent.id) === index);
}

function parseAgentInfo(path: string, text: string): AgentInfo[] {
  const id = agentIdFromPath(path);
  if (path.endsWith('.json')) {
    return parseJsonAgent(id, text);
  }

  return parseMarkdownAgent(id, text);
}

function parseJsonAgent(id: string, text: string): AgentInfo[] {
  try {
    return [toAgentInfo(id, JSON.parse(text))];
  } catch {
    return [];
  }
}

function parseMarkdownAgent(id: string, text: string): AgentInfo[] {
  const frontMatter = splitFrontMatter(text);
  return [toAgentInfo(id, frontMatter.data)];
}

function parseAgentRule(path: string, text: string): AgentRule[] {
  try {
    const data = asRecord(JSON.parse(text));
    if (data === null) {
      return [];
    }

    const topLevelLines = findTopLevelLines(text);
    const legacyKeys = legacyKeysOf(data);
    return [{
      kind: 'agent',
      path: normalizePath(path),
      id: agentIdFromPath(path),
      legacyKeys,
      hasPermissions: Object.hasOwn(data, 'permissions'),
      hasKiroUpgrade: Object.hasOwn(data, 'kiroUpgrade'),
      topLevelLines,
      legacyLine: firstLegacyLine(legacyKeys, topLevelLines),
      deniedCommands: deniedCommandsOf(data),
      permissionDenyMatches: permissionDenyMatchesOf(data)
    }];
  } catch {
    return [];
  }
}

function toAgentInfo(id: string, value: unknown): AgentInfo {
  const data = asRecord(value) ?? {};

  return {
    id,
    displayName: nonEmptyString(data.name) ?? id,
    resources: parseFileResources(data.resources),
    isDefault: false
  };
}

function parseFileResources(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap(resource => {
    if (typeof resource !== 'string' || !resource.startsWith(FILE_RESOURCE_PREFIX)) {
      return [];
    }

    return [normalizePath(resource.slice(FILE_RESOURCE_PREFIX.length))];
  });
}

function legacyKeysOf(data: Record<string, unknown>): Array<'toolsSettings' | 'allowedTools'> {
  return (['toolsSettings', 'allowedTools'] as const).filter(key => Object.hasOwn(data, key));
}

function deniedCommandsOf(data: Record<string, unknown>): string[] {
  const shell = asRecord(asRecord(data.toolsSettings)?.shell);
  const deniedCommands = shell?.deniedCommands;
  return Array.isArray(deniedCommands)
    ? deniedCommands.filter((command): command is string => typeof command === 'string')
    : [];
}

function permissionDenyMatchesOf(data: Record<string, unknown>): string[] {
  const permissions = asRecord(data.permissions);
  const rules = permissions?.rules;
  if (!Array.isArray(rules)) {
    return [];
  }

  return rules.flatMap(rule => permissionMatchesOf(rule));
}

function permissionMatchesOf(rule: unknown): string[] {
  const value = asRecord(rule);
  if (value?.capability !== 'shell' || value.effect !== 'deny' || !Array.isArray(value.match)) {
    return [];
  }

  return value.match.filter((match): match is string => typeof match === 'string');
}

function findTopLevelLines(text: string): AgentTopLevelLines {
  return (['toolsSettings', 'allowedTools', 'permissions', 'kiroUpgrade'] as const).reduce<AgentTopLevelLines>(
    (lines, key) => {
      const line = findTopLevelKeyLine(text, key);
      return line === undefined ? lines : { ...lines, [key]: line };
    },
    {}
  );
}

function findTopLevelKeyLine(text: string, key: string): number | undefined {
  let depth = 0;
  let inString = false;
  let escaped = false;
  let line = 1;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '\n') {
      line += 1;
    }

    if (inString) {
      const closesString = character === '"' && !escaped;
      escaped = character === '\\' ? !escaped : false;
      if (closesString) {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      if (depth === 1 && isKeyAt(text, index, key)) {
        return line;
      }
      inString = true;
    } else if (character === '{' || character === '[') {
      depth += 1;
    } else if (character === '}' || character === ']') {
      depth -= 1;
    }
  }

  return undefined;
}

function isKeyAt(text: string, start: number, key: string): boolean {
  const candidate = `"${key}"`;
  if (!text.startsWith(candidate, start)) {
    return false;
  }

  const next = text.slice(start + candidate.length).trimStart();
  return next.startsWith(':');
}

function firstLegacyLine(
  legacyKeys: Array<'toolsSettings' | 'allowedTools'>,
  lines: AgentTopLevelLines
): number | undefined {
  return legacyKeys
    .map(key => lines[key])
    .filter((line): line is number => line !== undefined)
    .sort((left, right) => left - right)[0];
}

function agentIdFromPath(path: string): string {
  const normalized = normalizePath(path);
  const fileName = normalized.slice(normalized.lastIndexOf('/') + 1);
  return fileName.replace(/\.(json|md)$/, '');
}

function defaultAgent(): AgentInfo {
  return {
    id: 'kiro',
    displayName: 'Kiro',
    resources: [],
    isDefault: true
  };
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}
