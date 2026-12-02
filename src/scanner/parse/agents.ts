import type { AgentInfo, RepoSnapshot } from '../../contracts.js';
import { splitFrontMatter } from '../frontmatter.js';
import { normalizePath } from '../paths.js';

const AGENTS_DIRECTORY = '.kiro/agents/';
const FILE_RESOURCE_PREFIX = 'file://';

/** Parses configured Kiro agents, or returns Kiro's default agent when none are valid. */
export function parseAgents(snapshot: RepoSnapshot): AgentInfo[] {
  const agents = snapshot.files
    .filter(isAgentPath)
    .sort()
    .flatMap(path => parseAgentFile(path, snapshot.contents[path]));

  return agents.length > 0 ? agents : [defaultAgent()];
}

function isAgentPath(path: string): boolean {
  return path.startsWith(AGENTS_DIRECTORY) && (path.endsWith('.json') || path.endsWith('.md'));
}

function parseAgentFile(path: string, text: string | undefined): AgentInfo[] {
  if (text === undefined) {
    return [];
  }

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

function toAgentInfo(id: string, value: unknown): AgentInfo {
  const data = isRecord(value) ? value : {};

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
