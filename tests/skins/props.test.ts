import type { PropKind, SkinContext, Stage } from '../../src/contracts';
import { drawProp } from '../../src/scene/skins/clay/props';
import { createFakeContext, type CanvasCall, type FakeCanvas } from './fake-context';

const PROP_X = 80;
const PROP_Y = 70;
const KINDS: readonly PropKind[] = ['scroll', 'board', 'clock'];
const STAGES: readonly Stage[] = ['cute', 'suspicious', 'scary'];

function skinContext(fake: FakeCanvas): SkinContext {
  return { ctx: fake.ctx, t: 1200, reducedMotion: false };
}

function draw(kind: PropKind, stage: Stage | null, exorcise = 0): FakeCanvas {
  const fake = createFakeContext();
  drawProp(skinContext(fake), kind, PROP_X, PROP_Y, stage, exorcise);
  return fake;
}

function callsNamed(calls: readonly CanvasCall[], name: string): readonly CanvasCall[] {
  return calls.filter((call) => call.name === name);
}

function colorStops(fake: FakeCanvas): readonly string[] {
  return callsNamed(fake.calls, 'gradient.addColorStop').map((call) => String(call.args[2]));
}

function hasArc(calls: readonly CanvasCall[], x: number, y: number, radius: number): boolean {
  return callsNamed(calls, 'arc').some((call) => call.args[0] === x && call.args[1] === y && call.args[2] === radius);
}

function hasEllipse(calls: readonly CanvasCall[], x: number, y: number, radiusX: number, radiusY: number): boolean {
  return callsNamed(calls, 'ellipse').some((call) => (
    call.args[0] === x && call.args[1] === y && call.args[2] === radiusX && call.args[3] === radiusY
  ));
}

function hasHookCurve(calls: readonly CanvasCall[]): boolean {
  return callsNamed(calls, 'bezierCurveTo').some((call) => (
    call.args[0] === 78 && call.args[1] === 61 && call.args[2] === 89 && call.args[3] === 60
    && call.args[4] === 88 && call.args[5] === 52
  ));
}

describe('clay rule props', () => {
  it('draws deterministic and distinct scroll, board, and clock silhouettes', () => {
    const recordings = KINDS.map((kind) => draw(kind, 'cute').calls);
    const repeated = KINDS.map((kind) => draw(kind, 'cute').calls);

    expect(recordings).toEqual(repeated);
    expect(new Set(recordings.map((calls) => JSON.stringify(calls))).size).toBe(KINDS.length);
    expect(callsNamed(recordings[0] ?? [], 'roundRect').length).toBeGreaterThanOrEqual(6);
    expect(callsNamed(recordings[1] ?? [], 'arc').length).toBeGreaterThanOrEqual(3);
    expect(callsNamed(recordings[2] ?? [], 'arc').length).toBeGreaterThanOrEqual(3);
  });

  it.each(KINDS)('fades the %s through three visibly different stage palettes', (kind) => {
    const recordings = STAGES.map((stage) => draw(kind, stage));

    expect(new Set(recordings.map((fake) => JSON.stringify(colorStops(fake)))).size).toBe(STAGES.length);
    expect(colorStops(recordings[0] ?? draw(kind, 'cute'))).not.toEqual(colorStops(recordings[2] ?? draw(kind, 'scary')));
  });

  it('treats a healthy prop without a stage as fresh clay', () => {
    expect(draw('scroll', null).calls).toEqual(draw('scroll', 'cute').calls);
  });

  it('restores worn clay with a deterministic fresh overlay and midpoint sparkles', () => {
    const first = draw('board', 'scary', 0.5);
    const second = draw('board', 'scary', 0.5);

    expect(first.calls).toEqual(second.calls);
    expect(callsNamed(first.calls, 'set:globalAlpha').some((call) => call.args[0] === 0.5)).toBe(true);
    expect(callsNamed(first.calls, 'set:globalCompositeOperation')).toHaveLength(1);
    expect(colorStops(first)).toContain('#a6c8ff');
    expect(colorStops(first)).toContain('#4a7fd6');
  });

  it('clamps exorcism progress to the zero-to-one range', () => {
    expect(draw('scroll', 'scary', -2).calls).toEqual(draw('scroll', 'scary', 0).calls);
    expect(draw('scroll', 'scary', 2).calls).toEqual(draw('scroll', 'scary', 1).calls);
    expect(draw('scroll', 'scary', Number.NaN).calls).toEqual(draw('scroll', 'scary', 0).calls);
  });

  it('adds wall overlap and floor contact shadows to mounted scrolls and boards', () => {
    const scroll = draw('scroll', 'cute');
    const board = draw('board', 'cute');

    expect(hasEllipse(scroll.calls, 83, 64, 23, 5)).toBe(true);
    expect(hasEllipse(scroll.calls, 80, 73, 23, 3.5)).toBe(true);
    expect(hasEllipse(board.calls, 83, 64, 23.5, 5)).toBe(true);
    expect(hasEllipse(board.calls, 80, 73, 23.5, 3.5)).toBe(true);
  });

  it('marks the clock face with a large hook and a disconnected spring', () => {
    const clock = draw('clock', 'cute');

    expect(hasArc(clock.calls, 83, 19, 6)).toBe(true);
    expect(hasHookCurve(clock.calls)).toBe(true);
    expect(hasArc(clock.calls, 99, 40, 3.2)).toBe(true);
    expect(hasArc(clock.calls, 104, 45, 3)).toBe(true);
    expect(hasEllipse(clock.calls, 80, 73, 25, 4)).toBe(true);
  });

  it.each(KINDS)('grounds the %s with contact and overlap shadows plus shared clay lighting', (kind) => {
    const fake = draw(kind, 'suspicious');

    expect(callsNamed(fake.calls, 'ellipse').length).toBeGreaterThanOrEqual(2);
    expect(callsNamed(fake.calls, 'set:filter').length).toBeGreaterThanOrEqual(2);
    expect(callsNamed(fake.calls, 'createRadialGradient').length).toBeGreaterThan(2);
    expect(callsNamed(fake.calls, 'stroke').length).toBeGreaterThan(2);
  });

  it('ignores non-finite anchors', () => {
    const fake = createFakeContext();

    drawProp(skinContext(fake), 'clock', Number.NaN, PROP_Y, 'cute', 0);

    expect(fake.calls).toEqual([]);
  });
});
