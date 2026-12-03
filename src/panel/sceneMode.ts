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

const INTEGER_SCALE_TOLERANCE = 1.1;

/** Fits the fixed logical scene into its container, keeping integer pixels only when they use the space well. */
export function sceneCanvasSize(availableWidth: number, availableHeight: number): { width: number; height: number } {
  const width = Math.max(0, Math.floor(availableWidth));
  const height = Math.max(0, Math.floor(availableHeight));
  const fittedScale = Math.min(width / SCENE_WIDTH, height / SCENE_HEIGHT);
  const integerScale = Math.floor(fittedScale);

  if (integerScale >= 1 && fittedScale / integerScale <= INTEGER_SCALE_TOLERANCE) {
    return { width: SCENE_WIDTH * integerScale, height: SCENE_HEIGHT * integerScale };
  }

  return {
    width: Math.floor(SCENE_WIDTH * fittedScale),
    height: Math.floor(SCENE_HEIGHT * fittedScale),
  };
}
