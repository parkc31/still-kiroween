import type { PanelDerived } from '../derive';
import { renderGhosts } from './ghosts';
import { renderHeader } from './header';
import { renderPipeline } from './pipeline';

export interface PanelLayoutProps {
  derived: PanelDerived;
  isDemo: boolean;
}

export function renderPanelLayout({ derived, isDemo }: PanelLayoutProps): string {
  const finalStage = derived.isFinalStage ? 'true' : 'false';

  return `<main class="still-kiroween-panel" data-final-stage="${finalStage}">
    ${renderHeader({
      hauntedPercent: derived.hauntedPercent,
      isDemo,
      isFinalStage: derived.isFinalStage,
    })}
    <section class="scene-frame" aria-label="Haunted office scene">
      <canvas id="still-kiroween-scene" width="480" height="300" style="width: 100%; height: auto">
        The haunted office scene needs Canvas support.
      </canvas>
    </section>
    ${renderPipeline(derived.agents)}
    ${renderGhosts(derived.ghosts, derived.selectedGhost?.ghost.id ?? null, derived.isClear)}
  </main>`;
}
