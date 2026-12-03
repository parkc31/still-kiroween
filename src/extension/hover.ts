import { displayModel } from './modelLabel.js';
import type { Ghost, ISODate, RunStatus } from '../contracts.js';

function daysBetween(start: ISODate, end: ISODate): number {
  const startTime = Date.parse(`${start}T00:00:00Z`);
  const endTime = Date.parse(`${end}T00:00:00Z`);
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) return 0;
  return Math.max(0, Math.floor((endTime - startTime) / 86_400_000));
}

function escapeMarkdown(value: string): string {
  return value.replace(/[\\`*_\[\]]/g, '\\$&');
}

function runningModel(agentId: string, runs: readonly RunStatus[]): string | null {
  const run = runs.find((candidate) => (
    candidate.agent === agentId &&
    candidate.state === 'working' &&
    candidate.model.trim().length > 0
  ));
  return run === undefined ? null : displayModel(run.model);
}

function possessionLines(ghost: Ghost, runs: readonly RunStatus[]): string[] {
  if (ghost.possesses.length === 0) return ['- No agent directly affected.'];

  return ghost.possesses.map((agentId) => {
    const model = runningModel(agentId, runs);
    return model
      ? `- ${escapeMarkdown(agentId)} (${escapeMarkdown(model)})`
      : `- ${escapeMarkdown(agentId)}`;
  });
}

function evidenceLines(ghost: Ghost): string[] {
  if (ghost.evidence.length === 0) return ['- No evidence recorded.'];

  return ghost.evidence.flatMap((evidence) => [
    `- **${escapeMarkdown(evidence.code)}**: ${escapeMarkdown(evidence.message)}`,
    `  Evidence: \`${escapeMarkdown(evidence.excerpt)}\``
  ]);
}

/** Builds the markdown shown when a ghost rule line is hovered. */
export function buildHoverMarkdown(
  ghost: Ghost,
  runs: readonly RunStatus[],
  today: ISODate
): string {
  const daysNeglected = daysBetween(ghost.since, today);
  const whatItDoes = ghost.evidence[0]?.message ?? 'This rule is no longer active.';

  return [
    '### Why it\'s a ghost',
    ...evidenceLines(ghost),
    '',
    '### Possesses',
    ...possessionLines(ghost, runs),
    '',
    '### Neglected',
    `${daysNeglected} days`,
    '',
    '### What it does',
    escapeMarkdown(whatItDoes)
  ].join('\n');
}

export const formatHover = buildHoverMarkdown;
