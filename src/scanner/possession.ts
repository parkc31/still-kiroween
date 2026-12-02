import type { AgentInfo } from '../contracts.js';
import { globMatchAny } from './paths.js';
import type { AgentRule } from './parse/agents.js';
import type { HookRule } from './parse/hooks.js';
import type { SteeringRule } from './parse/steering.js';

export type PossessionRule = SteeringRule | AgentRule | HookRule;

/**
 * Resolves the agents affected by already-detected ghost rules.
 * The optional final argument reflects chat.disableInheritingDefaultResources.
 */
export function resolvePossession(
  rules: readonly PossessionRule[],
  agents: readonly AgentInfo[],
  files: readonly string[],
  defaultResourceInheritanceDisabled = false
): Map<string, string[]> {
  return [...rules]
    .sort((left, right) => left.path.localeCompare(right.path))
    .reduce((possessions, rule) => new Map([
      ...possessions,
      [rule.path, possessedAgents(rule, agents, files, defaultResourceInheritanceDisabled)]
    ]), new Map<string, string[]>());
}

function possessedAgents(
  rule: PossessionRule,
  agents: readonly AgentInfo[],
  files: readonly string[],
  defaultResourceInheritanceDisabled: boolean
): string[] {
  if (rule.kind === 'hook') {
    return [];
  }

  if (rule.kind === 'agent') {
    return [rule.id];
  }

  return steeringPossession(rule, agents, files, defaultResourceInheritanceDisabled);
}

function steeringPossession(
  rule: SteeringRule,
  agents: readonly AgentInfo[],
  files: readonly string[],
  defaultResourceInheritanceDisabled: boolean
): string[] {
  const resourceMatches = agents.filter(agent => globMatchAny(rule.path, agent.resources));
  const defaultAgents = agents.filter(agent => agent.isDefault);
  const inheritedAgents = rule.inclusion === 'always' && !defaultResourceInheritanceDisabled
    ? agents.filter(agent => !agent.isDefault)
    : [];
  const matchedDefaultAgents = rule.inclusion === 'fileMatch' && matchesRepositoryFile(rule, files)
    ? defaultAgents
    : [];

  return uniqueSortedIds([...resourceMatches, ...defaultAgentsForAlways(rule, defaultAgents), ...inheritedAgents, ...matchedDefaultAgents]);
}

function defaultAgentsForAlways(rule: SteeringRule, defaultAgents: readonly AgentInfo[]): readonly AgentInfo[] {
  return rule.inclusion === 'always' ? defaultAgents : [];
}

function matchesRepositoryFile(rule: SteeringRule, files: readonly string[]): boolean {
  return files.some(file => globMatchAny(file, rule.patterns));
}

function uniqueSortedIds(agents: readonly AgentInfo[]): string[] {
  return [...new Set(agents.map(agent => agent.id))].sort((left, right) => left.localeCompare(right));
}
