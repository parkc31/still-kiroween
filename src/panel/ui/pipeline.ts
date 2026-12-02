import type { RunStatus } from '../../contracts';
import type { DerivedAgent } from '../derive';
import { escapeHtml } from './escape';

const RUN_STATES: readonly RunStatus['state'][] = [
  'working',
  'done',
  'blocked',
  'waiting',
  'idle',
  'stopped',
];

export function renderPipeline(agents: readonly DerivedAgent[]): string {
  const rows = agents.map(renderAgentRow).join('');
  const content = rows || '<li class="empty-row">No agents found.</li>';

  return `<section class="panel-section pipeline" aria-labelledby="pipeline-heading">
    <h2 id="pipeline-heading">PIPELINE</h2>
    <ul class="pipeline__list">${content}</ul>
  </section>`;
}

function renderAgentRow({ agent, run, notDirectlyAffected }: DerivedAgent): string {
  const progress = normalizeProgress(run?.tasksDone ?? 0, run?.tasksTotal ?? 0);
  const model = run?.model.trim() || '—';
  const state = normalizeRunState(run?.state);
  const task = run?.task ?? 'No task assigned';
  const unaffected = notDirectlyAffected
    ? '<span class="agent-row__unaffected">Not directly affected</span>'
    : '';

  return `<li class="agent-row" data-agent-id="${escapeHtml(agent.id)}">
    <div class="agent-row__identity">
      <span class="agent-row__name">${escapeHtml(agent.displayName)}</span>
      <span class="agent-row__model">${escapeHtml(model)}</span>
    </div>
    <div class="agent-row__progress">
      <progress value="${progress.value}" max="${progress.max}" aria-label="${escapeHtml(agent.displayName)} task progress"></progress>
      <span>${progress.completed}/${progress.total}</span>
    </div>
    <div class="agent-row__meta">
      <span class="status status--${state}">${formatState(state)}</span>
      <span class="agent-row__task">${escapeHtml(task)}</span>
      ${unaffected}
    </div>
  </li>`;
}

function normalizeProgress(completed: number, total: number): {
  completed: number;
  total: number;
  value: number;
  max: number;
} {
  const safeTotal = toNonNegativeInteger(total);
  const safeCompleted = Math.min(toNonNegativeInteger(completed), safeTotal);

  return {
    completed: safeCompleted,
    total: safeTotal,
    value: safeCompleted,
    max: Math.max(1, safeTotal),
  };
}

function toNonNegativeInteger(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function normalizeRunState(value: unknown): RunStatus['state'] {
  if (typeof value === 'string' && RUN_STATES.includes(value as RunStatus['state'])) return value as RunStatus['state'];
  return 'idle';
}

function formatState(state: RunStatus['state']): string {
  return `${state.slice(0, 1).toUpperCase()}${state.slice(1)}`;
}
