import type { PanelMode } from './hostBridge';

export type PanelView = 'sidebar' | 'scene';
export type SceneGhostAction = 'select' | 'exorcise';

const SCENE_WIDTH = 480;
const SCENE_HEIGHT = 300;

/** Uses a requested view first, then reserves the web demo's default for the stage. */
export function resolvePanelView(
  urlView: PanelView | undefined,
  declaredView: string | undefined,
  mode: PanelMode,
): PanelView {
  if (urlView !== undefined) return urlView;
  if (mode === 'web') return 'scene';
  return declaredView === 'scene' ? 'scene' : 'sidebar';
}

/** A selected ghost is exorcised only when the scene receives the same ghost again. */
export function sceneGhostAction(
  view: PanelView,
  selectedGhostId: string | null,
  ghostId: string,
): SceneGhostAction {
  return view === 'scene' && selectedGhostId === ghostId ? 'exorcise' : 'select';
}

/** Fits the fixed logical scene into its host with a pure, aspect-preserving contain scale. */
export function sceneCanvasSize(availableWidth: number, availableHeight: number): { width: number; height: number } {
  if (![availableWidth, availableHeight].every((value) => Number.isFinite(value) && value > 0)) {
    return { width: 0, height: 0 };
  }
  const scale = Math.min(availableWidth / SCENE_WIDTH, availableHeight / SCENE_HEIGHT);
  return { width: SCENE_WIDTH * scale, height: SCENE_HEIGHT * scale };
}
