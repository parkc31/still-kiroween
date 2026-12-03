/** Fractions of the editor area. Left: code. Right column: scene on top, terminal below. */
export const LAYOUT_LEFT_WIDTH = 0.4;
export const LAYOUT_SCENE_HEIGHT = 0.62;

export interface EditorLayoutNode {
  size?: number;
  groups?: EditorLayoutNode[];
}

export interface EditorLayout {
  orientation: 0 | 1;
  groups: EditorLayoutNode[];
}

/**
 * Three editor groups: 1 = code (left), 2 = Still Kiroween (top right),
 * 3 = terminal (bottom right). orientation 0 splits left to right.
 */
export function buildEditorLayout(
  leftWidth: number = LAYOUT_LEFT_WIDTH,
  sceneHeight: number = LAYOUT_SCENE_HEIGHT
): EditorLayout {
  return {
    orientation: 0,
    groups: [
      { size: leftWidth },
      {
        size: 1 - leftWidth,
        groups: [{ size: sceneHeight }, { size: 1 - sceneHeight }]
      }
    ]
  };
}
