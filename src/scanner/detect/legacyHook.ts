import type { Evidence, RepoSnapshot } from '../../contracts.js';
import type { HookRule } from '../parse/hooks.js';

export const LEGACY_TRIGGERS = {
  agentSpawn: 'SessionStart',
  agentStop: 'Stop',
  promptSubmit: 'UserPromptSubmit',
  preToolUse: 'PreToolUse',
  postToolUse: 'PostToolUse',
  fileCreated: 'PostFileCreate',
  fileEdited: 'PostFileSave',
  fileDeleted: 'PostFileDelete',
  preTaskExecution: 'PreTaskExec',
  postTaskExecution: 'PostTaskExec'
} as const;

/** Detects enabled pre-1.0 hooks that Kiro no longer reads. */
export function detectLegacyHook(rule: HookRule, snapshot: RepoSnapshot): Evidence[] {
  if (rule.format !== 'legacy' || !rule.enabled || rule.triggers.includes('userTriggered')) {
    return [];
  }

  const trigger = rule.triggers[0];
  const triggerDescription = trigger === undefined ? 'Legacy hook' : `Legacy ${trigger} hook`;
  return [{
    code: 'legacy-hook',
    message: `${triggerDescription} is not read by Kiro IDE 1.0 or CLI V3.`,
    ...(rule.whenLine === undefined ? {} : { line: rule.whenLine }),
    excerpt: excerptAt(snapshot.contents[rule.path], rule.whenLine, 'when.type')
  }];
}

function excerptAt(text: string | undefined, lineNumber: number | undefined, fallback: string): string {
  if (text === undefined || lineNumber === undefined) {
    return fallback;
  }

  const line = text.split(/\r?\n/)[lineNumber - 1];
  return line === undefined ? fallback : truncate(line);
}

function truncate(value: string): string {
  return value.length <= 160 ? value : value.slice(0, 160);
}
