import type { PanelView } from '../sceneMode';
import type { PanelDerived } from '../derive';
import { escapeHtml } from './escape';
import { renderGhosts } from './ghosts';
import { renderHeader } from './header';
import { renderPipeline } from './pipeline';

export interface PanelLayoutProps {
  derived: PanelDerived;
  isDemo: boolean;
  view?: PanelView;
}

export function renderPanelLayout({ derived, isDemo, view = 'sidebar' }: PanelLayoutProps): string {
  return view === 'scene'
    ? renderSceneOnlyLayout(derived)
    : renderSidebarLayout(derived, isDemo);
}

function renderSidebarLayout(derived: PanelDerived, isDemo: boolean): string {
  const finalStage = derived.isFinalStage ? 'true' : 'false';

  return `<main class="still-kiroween-panel" data-final-stage="${finalStage}">
    ${renderHeader({
      hauntedPercent: derived.hauntedPercent,
      isDemo,
      isFinalStage: derived.isFinalStage,
    })}
    ${renderSceneFrame()}
    ${renderPipeline(derived.agents, { collapseIdle: !isDemo })}
    ${renderGhosts(derived.ghosts, derived.selectedGhost?.ghost.id ?? null, derived.isClear)}
  </main>`;
}

function renderSceneOnlyLayout(derived: PanelDerived): string {
  const summary = `${formatPercent(derived.hauntedPercent)}% haunted · ${derived.ghosts.length} ${derived.ghosts.length === 1 ? 'ghost' : 'ghosts'}`;

  return `<main class="still-kiroween-panel still-kiroween-panel--scene-only" data-final-stage="${derived.isFinalStage}">
    ${renderSceneFrame(true)}
    <section class="visually-hidden" aria-label="Haunted office details">
      <h1>Still Kiroween</h1>
      <p>${summary}</p>
      ${renderSceneDetails(derived)}
    </section>
  </main>`;
}

function renderSceneFrame(sceneOnly = false): string {
  const canvas = `<canvas id="still-kiroween-scene" width="480" height="300">
      The haunted office scene needs Canvas support.
    </canvas>`;
  const content = sceneOnly ? `<div class="scene-frame__canvas-area">${canvas}</div>` : canvas;
  return `<section class="scene-frame${sceneOnly ? ' scene-frame--scene-only' : ''}" aria-label="Haunted office scene">
    ${content}
  </section>`;
}

function renderSceneDetails(derived: PanelDerived): string {
  if (derived.ghosts.length === 0) return '<p>All clear. Merry Christmas.</p>';

  const rows = derived.ghosts.map(({ ghost, haunting }) => {
    const evidence = ghost.evidence.map(({ code, message, excerpt }) => (
      `${escapeHtml(code)}: ${escapeHtml(message)} Evidence: ${escapeHtml(excerpt)}`
    )).join(' ');
    const selected = ghost.id === derived.selectedGhost?.ghost.id;
    return `<li><button type="button" class="stage-a11y__ghost" data-ghost-id="${escapeHtml(ghost.id)}" aria-pressed="${selected}">${escapeHtml(ghost.ruleFile)}. ${haunting.stage}. ${evidence}</button></li>`;
  }).join('');
  return `<ul>${rows}</ul>`;
}

function formatPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.min(100, Math.max(0, value)));
}
