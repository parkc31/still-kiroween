export type PanelView = 'sidebar' | 'scene';
export type SceneGhostAction = 'select' | 'exorcise';

const SCENE_WIDTH = 480;
const SCENE_HEIGHT = 300;

/** Chooses the compact scene view from an explicit URL parameter or host markup. */
export function resolvePanelView(urlView: PanelView | undefined, declaredView: string | undefined): PanelView {
  if (urlView === 'scene' || declaredView === 'scene') return 'scene';
  return 'sidebar';
}

/** A selected ghost is exorcised only when the scene receives the same ghost again. */
export function sceneGhostAction(
  view: PanelView,
  selectedGhostId: string | null,
  ghostId: string,
): SceneGhostAction {
  return view === 'scene' && selectedGhostId === ghostId ? 'exorcise' : 'select';
}

/** Fits the fixed logical scene into its container and preserves integer scaling when possible. */
export function sceneCanvasSize(availableWidth: number, availableHeight: number): { width: number; height: number } {
  const width = Math.max(0, Math.floor(availableWidth));
  const height = Math.max(0, Math.floor(availableHeight));
  const integerScale = Math.floor(Math.min(width / SCENE_WIDTH, height / SCENE_HEIGHT));

  if (integerScale >= 1) {
    return { width: SCENE_WIDTH * integerScale, height: SCENE_HEIGHT * integerScale };
  }

  const scale = Math.min(width / SCENE_WIDTH, height / SCENE_HEIGHT);
  return {
    width: Math.floor(SCENE_WIDTH * scale),
    height: Math.floor(SCENE_HEIGHT * scale),
  };
}
