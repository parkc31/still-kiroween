import type { SkinContext } from '../../src/contracts';
import { drawMiniGhost, drawSilhouette } from '../../src/scene/skins/clay/ghost';
import { createFakeContext, type CanvasCall, type FakeCanvas } from './fake-context';

const GHOST_X = 60;
const GHOST_Y = 80;

function skinContext(fake: FakeCanvas, t = 1200, reducedMotion = false): SkinContext {
  return { ctx: fake.ctx, t, reducedMotion };
}

function drawMini(t = 1200, reducedMotion = false): FakeCanvas {
  const fake = createFakeContext();
  drawMiniGhost(skinContext(fake, t, reducedMotion), GHOST_X, GHOST_Y);
  return fake;
}

function drawTall(scale = 1): FakeCanvas {
  const fake = createFakeContext();
  drawSilhouette(skinContext(fake), GHOST_X, GHOST_Y, scale);
  return fake;
}

function callsNamed(calls: readonly CanvasCall[], name: string): readonly CanvasCall[] {
  return calls.filter((call) => call.name === name);
}

function colorStops(fake: FakeCanvas): readonly string[] {
  return callsNamed(fake.calls, 'gradient.addColorStop').map((call) => String(call.args[2]));
}

describe('clay mini ghost', () => {
  it('draws a small rounded floating ghost with two dark eyes', () => {
    const fake = drawMini();

    expect(callsNamed(fake.calls, 'ellipse')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'set:filter')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'bezierCurveTo').length).toBeGreaterThanOrEqual(4);
    expect(callsNamed(fake.calls, 'arc').length).toBeGreaterThanOrEqual(5);
    expect(colorStops(fake)).toEqual(expect.arrayContaining(['#fffaf0', '#c9c2bd', '#514b49', '#171313']));
  });

  it('bobs deterministically with time and freezes for reduced motion', () => {
    expect(drawMini(500).calls).toEqual(drawMini(500).calls);
    expect(drawMini(500).calls).not.toEqual(drawMini(1000).calls);
    expect(drawMini(500, true).calls).toEqual(drawMini(1000, true).calls);
  });
});

describe('clay horror silhouette', () => {
  it('draws a tall thin black figure with two red point eyes', () => {
    const fake = drawTall();
    const stops = colorStops(fake);

    expect(callsNamed(fake.calls, 'roundRect')).toHaveLength(8);
    expect(callsNamed(fake.calls, 'ellipse')).toHaveLength(1);
    expect(stops).toEqual(expect.arrayContaining(['#181515', '#030202', '#ff8a80', '#d33c33']));
    expect(stops.filter((color) => color === '#ff8a80')).toHaveLength(2);
  });

  it('is deterministic and clamps excessive scale', () => {
    expect(drawTall(1.4).calls).toEqual(drawTall(1.4).calls);
    expect(drawTall(99).calls).toEqual(drawTall(3).calls);
  });

  it('does not draw zero, negative, or non-finite scales', () => {
    expect(drawTall(0).calls).toEqual([]);
    expect(drawTall(-1).calls).toEqual([]);
    expect(drawTall(Number.NaN).calls).toEqual([]);
  });

  it('ignores non-finite anchors for both ghost forms', () => {
    const mini = createFakeContext();
    const silhouette = createFakeContext();

    drawMiniGhost(skinContext(mini), Number.NaN, GHOST_Y);
    drawSilhouette(skinContext(silhouette), GHOST_X, Number.POSITIVE_INFINITY, 1);

    expect(mini.calls).toEqual([]);
    expect(silhouette.calls).toEqual([]);
  });
});
