import type { Evidence, RepoSnapshot, Stage } from '../../contracts.js';
import type { AgentRule } from '../parse/agents.js';

const LEGACY_AGENT_MESSAGE = 'toolsSettings/allowedTools are no longer read; edit permissions instead.';
const UNUPGRADED_AGENT_MESSAGE = 'Kiro will rewrite this profile on its next load; review the generated permissions.';

/** Detects retained pre-V3 agent settings that Kiro no longer reads. */
export function detectLegacyAgent(rule: AgentRule, snapshot: RepoSnapshot): Evidence[] {
  if (rule.legacyKeys.length === 0) {
    return [];
  }

  if (!rule.hasPermissions) {
    return [standardEvidence(rule, snapshot, UNUPGRADED_AGENT_MESSAGE)];
  }

  const missingMatches = rule.deniedCommands.filter(command =>
    !rule.permissionDenyMatches.includes(toPermissionGlob(command))
  );
  if (missingMatches.length > 0) {
    return missingMatches.map(command => mismatchEvidence(rule, snapshot, command));
  }

  return [standardEvidence(rule, snapshot, rule.hasPermissions ? LEGACY_AGENT_MESSAGE : UNUPGRADED_AGENT_MESSAGE)];
}

/** Returns the highest stage implied by a parsed legacy-agent profile. */
export function legacyAgentMaxStage(rule: AgentRule): Stage {
  if (!rule.hasPermissions) {
    return 'suspicious';
  }

  const hasUnmigratedDeny = rule.deniedCommands.some(command =>
    !rule.permissionDenyMatches.includes(toPermissionGlob(command))
  );
  return hasUnmigratedDeny ? 'scary' : 'suspicious';
}

/** Converts the observed CLI 3.6.2 denied-command form to its permission glob. */
export function toPermissionGlob(command: string): string {
  return command.replace(/\.\*$/, '*');
}

function mismatchEvidence(rule: AgentRule, snapshot: RepoSnapshot, command: string): Evidence {
  const line = findCommandLine(snapshot.contents[rule.path], command) ?? rule.legacyLine;
  return {
    code: 'legacy-agent',
    message: `toolsSettings denies \`${command}\`, but Kiro only reads permissions — this command is allowed.`,
    ...(line === undefined ? {} : { line }),
    excerpt: excerptAt(snapshot.contents[rule.path], line, command)
  };
}

function standardEvidence(rule: AgentRule, snapshot: RepoSnapshot, message: string): Evidence {
  return {
    code: 'legacy-agent',
    message,
    ...(rule.legacyLine === undefined ? {} : { line: rule.legacyLine }),
    excerpt: excerptAt(snapshot.contents[rule.path], rule.legacyLine, rule.legacyKeys[0] ?? 'legacy agent setting')
  };
}

function findCommandLine(text: string | undefined, command: string): number | undefined {
  if (text === undefined) {
    return undefined;
  }

  const index = text.split(/\r?\n/).findIndex(line => line.includes(command));
  return index < 0 ? undefined : index + 1;
}

function excerptAt(text: string | undefined, lineNumber: number | undefined, fallback: string): string {
  if (text === undefined || lineNumber === undefined) {
    return fallback;
  }

  const line = text.split(/\r?\n/)[lineNumber - 1];
  if (line === undefined) {
    return fallback;
  }

  return line.length <= 160 ? line : line.slice(0, 160);
}
