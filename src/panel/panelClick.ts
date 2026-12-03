import type { PanelView } from './sceneMode';

export interface PanelClickOptions {
  event: MouseEvent;
  view: PanelView;
  exorciseGhost(ghostId: string): void;
  undo(): void;
  copyFix(): void;
  closeStageNotice(): void;
  selectSample(sampleId: string): void;
  toggleRot(): void;
  selectGhost(ghostId: string): void;
  clearSceneSelection(): void;
  consumeSceneGhostClick(): boolean;
}

/** Routes delegated panel clicks while keeping DOM lookups at the UI boundary. */
export function handlePanelClick(options: PanelClickOptions): void {
  const target = options.event.target;
  if (!(target instanceof Element)) return;

  const actionTarget = target.closest<HTMLElement>('[data-action]');
  if (runAction(actionTarget, options)) return;

  const ghostButton = target.closest<HTMLElement>('[data-ghost-id]');
  if (ghostButton?.dataset.ghostId !== undefined) {
    options.selectGhost(ghostButton.dataset.ghostId);
    return;
  }
  if (options.view !== 'scene' || target.closest('#still-kiroween-scene') === null) return;
  if (!options.consumeSceneGhostClick()) options.clearSceneSelection();
}

function runAction(target: HTMLElement | null, options: PanelClickOptions): boolean {
  const action = target?.dataset.action;
  if (action === 'exorcise') {
    const ghostId = target?.dataset.ghostId;
    if (ghostId !== undefined) options.exorciseGhost(ghostId);
    return true;
  }
  if (action === 'undo') {
    options.undo();
    return true;
  }
  if (action === 'copy-fix') {
    options.copyFix();
    return true;
  }
  if (action === 'close-stage-notice') {
    options.closeStageNotice();
    return true;
  }
  if (action === 'select-sample') {
    const sampleId = target?.dataset.sampleId;
    if (sampleId !== undefined) options.selectSample(sampleId);
    return true;
  }
  if (action === 'toggle-rot') {
    options.toggleRot();
    return true;
  }
  return false;
}
