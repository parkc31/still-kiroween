import { resolvePanelView, sceneCanvasSize, sceneGhostAction } from '../../src/panel/sceneMode';

describe('scene-only panel mode', () => {
  it('uses the stage by default for the web demo while retaining explicit sidebar URLs', () => {
    expect(resolvePanelView(undefined, undefined, 'web')).toBe('scene');
    expect(resolvePanelView('sidebar', undefined, 'web')).toBe('sidebar');
    expect(resolvePanelView('scene', undefined, 'web')).toBe('scene');
  });

  it('keeps the extension sidebar unless its editor markup requests the scene', () => {
    expect(resolvePanelView(undefined, undefined, 'host')).toBe('sidebar');
    expect(resolvePanelView(undefined, 'sidebar', 'host')).toBe('sidebar');
    expect(resolvePanelView(undefined, 'scene', 'host')).toBe('scene');
  });

  it('exorcises when the scene selects the same ghost twice', () => {
    expect(sceneGhostAction('scene', null, 'dead-path')).toBe('select');
    expect(sceneGhostAction('scene', 'dead-path', 'dead-path')).toBe('exorcise');
    expect(sceneGhostAction('sidebar', 'dead-path', 'dead-path')).toBe('select');
  });

  it('uses a pure contain fit without distorting or snapping the logical scene', () => {
    expect(sceneCanvasSize(650, 330)).toEqual({ width: 528, height: 330 });
    expect(sceneCanvasSize(1400, 600)).toEqual({ width: 960, height: 600 });
    expect(sceneCanvasSize(1100, 700)).toEqual({ width: 1100, height: 687.5 });
    expect(sceneCanvasSize(300, 200)).toEqual({ width: 300, height: 187.5 });
    expect(sceneCanvasSize(Number.NaN, 300)).toEqual({ width: 0, height: 0 });
  });
});
