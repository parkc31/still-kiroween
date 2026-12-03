import type { Evidence, ExorciseFn, Ghost, GhostKind, HauntingAtFn, ScanFn, Stage } from '../contracts.js';
import { detectBrokenHook } from './detect/brokenHook.js';
import { detectDeadPaths } from './detect/deadPath.js';
import { detectLegacyAgent, legacyAgentMaxStage } from './detect/legacyAgent.js';
import { detectLegacyHook } from './detect/legacyHook.js';
import { detectZeroMatch } from './detect/zeroMatch.js';
import { defaultResourceInheritanceDisabled, parseAgentRules, parseAgents, type AgentRule } from './parse/agents.js';
import { parseHook, type HookRule } from './parse/hooks.js';
import { parseSteering, type SteeringRule } from './parse/steering.js';
import { resolvePossession } from './possession.js';
import { exorcise as createExorcism } from './exorcise.js';
import { hauntingAt as calculateHaunting } from './haunting.js';
import { normalizeSnapshot } from './snapshot.js';

type ScannableRule = SteeringRule | HookRule | AgentRule;

/** Calculates deterministic haunting severity for a ghost on a supplied date. */
export const hauntingAt: HauntingAtFn = calculateHaunting;

/** Builds a deterministic, evidence-specific repair proposal without modifying its inputs. */
export const exorcise: ExorciseFn = createExorcism;

/** Scans a normalized repository snapshot for the five supported stale-rule ghost types. */
export const scan: ScanFn = snapshot => {
  const normalizedSnapshot = normalizeSnapshot(snapshot);
  const agents = parseAgents(normalizedSnapshot);
  const rules = parseRules(normalizedSnapshot);
  const possessions = resolvePossession(
    rules,
    agents,
    normalizedSnapshot.files,
    defaultResourceInheritanceDisabled(normalizedSnapshot)
  );
  const ghosts = rules
    .map(rule => createGhost(rule, normalizedSnapshot, possessions.get(rule.path) ?? []))
    .filter((ghost): ghost is Ghost => ghost !== null)
    .sort((left, right) => left.ruleFile.localeCompare(right.ruleFile));
  const hauntedRuleFiles = new Set(ghosts.map(ghost => ghost.ruleFile));

  return {
    repo: normalizedSnapshot.name,
    isDemo: normalizedSnapshot.isDemo,
    scannedAt: normalizedSnapshot.scannedAt,
    agents,
    ghosts,
    healthyRules: rulePaths(normalizedSnapshot.files)
      .filter(path => !hauntedRuleFiles.has(path))
      .sort((left, right) => left.localeCompare(right))
  };
};

function parseRules(snapshot: Parameters<ScanFn>[0]): ScannableRule[] {
  const steeringRules = snapshot.files
    .filter(path => path.startsWith('.kiro/steering/') && path.endsWith('.md'))
    .flatMap(path => {
      const text = snapshot.contents[path];
      return text === undefined ? [] : [parseSteering(path, text)];
    });
  const hookRules = snapshot.files
    .filter(isHookPath)
    .flatMap(path => {
      const text = snapshot.contents[path];
      const hook = text === undefined ? null : parseHook(path, text);
      return hook === null ? [] : [hook];
    });

  return [...steeringRules, ...hookRules, ...parseAgentRules(snapshot)]
    .sort((left, right) => left.path.localeCompare(right.path));
}

function createGhost(
  rule: ScannableRule,
  snapshot: Parameters<ScanFn>[0],
  possesses: string[]
): Ghost | null {
  const evidence = detectEvidence(rule, snapshot);
  if (evidence.length === 0) {
    return null;
  }

  const kind = kindFor(evidence);
  return {
    id: rule.path,
    ruleFile: rule.path,
    kind,
    evidence,
    maxStage: maxStageFor(rule, kind),
    possesses: kind === 'wandering' ? [] : possesses,
    since: snapshot.lastModified[rule.path] ?? snapshot.scannedAt
  };
}

function detectEvidence(rule: ScannableRule, snapshot: Parameters<ScanFn>[0]): Evidence[] {
  if (rule.kind === 'steering') {
    return [...detectDeadPaths(rule, snapshot), ...detectZeroMatch(rule, snapshot)];
  }
  if (rule.kind === 'agent') {
    return detectLegacyAgent(rule, snapshot);
  }
  return [...detectLegacyHook(rule, snapshot), ...detectBrokenHook(rule, snapshot)];
}

function kindFor(evidence: readonly Evidence[]): GhostKind {
  if (evidence.some(item => item.code === 'dead-path')) {
    return 'possessing';
  }
  if (evidence.some(item => item.code === 'legacy-hook' || item.code === 'legacy-agent')) {
    return 'zombie';
  }
  return 'wandering';
}

function maxStageFor(rule: ScannableRule, kind: GhostKind): Stage {
  if (kind === 'possessing') {
    return 'scary';
  }
  if (kind === 'wandering') {
    return 'suspicious';
  }
  return rule.kind === 'agent' ? legacyAgentMaxStage(rule) : 'scary';
}

function rulePaths(files: readonly string[]): string[] {
  return files.filter(path =>
    (path.startsWith('.kiro/steering/') && path.endsWith('.md'))
    || isHookPath(path)
    || (path.startsWith('.kiro/agents/') && path.endsWith('.json'))
  );
}

function isHookPath(path: string): boolean {
  return path.startsWith('.kiro/hooks/') && (path.endsWith('.kiro.hook') || path.endsWith('.json'));
}
