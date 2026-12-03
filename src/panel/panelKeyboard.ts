import { nextGhostId } from './keyboard';
import type { PanelView } from './sceneMode';

export interface PanelKeyboardOptions {
  event: KeyboardEvent;
  view: PanelView;
  selectedGhostId: string | null;
  ghostIds: readonly string[];
  activeGhostId: string | null;
  clearSelection(): void;
  focusGhost(ghostId: string | null): void;
  selectGhost(ghostId: string): void;
  exorciseGhost(ghostId: string): void;
}

/** Applies the documented ghost-list shortcuts without taking focus from editable controls. */
export function handlePanelKeyboard(options: PanelKeyboardOptions): void {
  const { event, view, selectedGhostId, ghostIds, activeGhostId } = options;
  if (isEditableTarget(event.target)) return;
  if (view === 'scene' && event.key === 'Escape') {
    event.preventDefault();
    options.clearSelection();
    return;
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const direction = event.key === 'ArrowDown' ? 'next' : 'previous';
    options.focusGhost(nextGhostId(ghostIds, activeGhostId ?? selectedGhostId, direction));
    return;
  }
  const ghostId = activeGhostId ?? selectedGhostId;
  if (event.key === 'Enter' && ghostId !== null) {
    event.preventDefault();
    options.selectGhost(ghostId);
    return;
  }
  if (event.key.toLowerCase() === 'e' && selectedGhostId !== null) {
    event.preventDefault();
    options.exorciseGhost(selectedGhostId);
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement
    || target instanceof HTMLTextAreaElement
    || target instanceof HTMLSelectElement;
}
