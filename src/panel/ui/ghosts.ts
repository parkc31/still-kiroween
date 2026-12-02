import type { Stage } from '../../contracts';
import type { DerivedGhost } from '../derive';
import { escapeHtml } from './escape';

export function renderGhosts(
  ghosts: readonly DerivedGhost[],
  selectedGhostId: string | null,
  isClear: boolean,
): string {
  const content = isClear
    ? '<p class="clear-state" role="status">All clear. Merry Christmas.</p>'
    : `<ul class="ghosts__list">${ghosts.map((row) => renderGhostRow(row, selectedGhostId)).join('')}</ul>`;

  return `<section class="panel-section ghosts" aria-labelledby="ghosts-heading">
    <h2 id="ghosts-heading">GHOSTS</h2>
    ${content}
  </section>`;
}

function renderGhostRow({ ghost, haunting }: DerivedGhost, selectedGhostId: string | null): string {
  const targets = formatTargets(ghost.possesses);
  const selected = ghost.id === selectedGhostId;
  const stage = formatStage(haunting.stage);

  return `<li class="ghost-row">
    <button type="button" class="ghost-row__button" data-ghost-id="${escapeHtml(ghost.id)}" aria-pressed="${selected}">
      <span class="ghost-row__rule">${escapeHtml(ghost.ruleFile)} → ${escapeHtml(targets)}</span>
      <span class="stage-badge stage-badge--${haunting.stage}">${stage}</span>
    </button>
  </li>`;
}

function formatTargets(agentIds: readonly string[]): string {
  if (agentIds.length === 0) return 'No agent';
  return agentIds.map(formatAgentId).join(', ');
}

function formatAgentId(agentId: string): string {
  return agentId.split('-').map(capitalize).join(' ');
}

function capitalize(value: string): string {
  if (value === 'api') return 'API';
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;
}

function formatStage(stage: Stage): string {
  return `${stage.slice(0, 1).toUpperCase()}${stage.slice(1)}`;
}
