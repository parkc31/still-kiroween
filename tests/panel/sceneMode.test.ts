import { resolvePanelView, sceneCanvasSize, sceneGhostAction } from '../../src/panel/sceneMode';

describe('scene-only panel mode', () => {
  it('uses the scene URL view and accepts host-declared scene markup', () => {
    expect(resolvePanelView('scene', undefined)).toBe('scene');
    expect(resolvePanelView(undefined, 'scene')).toBe('scene');
    expect(resolvePanelView(undefined, undefined)).toBe('sidebar');
    expect(resolvePanelView(undefined, 'sidebar')).toBe('sidebar');
  });

  it('exorcises when the scene selects the same ghost twice', () => {
    expect(sceneGhostAction('scene', null, 'dead-path')).toBe('select');
    expect(sceneGhostAction('scene', 'dead-path', 'dead-path')).toBe('exorcise');
    expect(sceneGhostAction('sidebar', 'dead-path', 'dead-path')).toBe('select');
  });

  it('uses a fitted fractional scale when integer scaling would leave too much room', () => {
    expect(sceneCanvasSize(1400, 600)).toEqual({ width: 960, height: 600 });
    expect(sceneCanvasSize(1100, 700)).toEqual({ width: 1100, height: 687 });
    expect(sceneCanvasSize(300, 200)).toEqual({ width: 300, height: 187 });
  });
});
