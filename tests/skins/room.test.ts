import type { SkinContext } from '../../src/contracts';
import { drawBackground, drawDesk, parallax } from '../../src/scene/skins/clay/room';
import { createFakeContext, type CanvasCall, type FakeCanvas } from './fake-context';

const WIDTH = 480;
const HEIGHT = 300;

function skinContext(fake: FakeCanvas, t: number, reducedMotion = false): SkinContext {
  return { ctx: fake.ctx, t, reducedMotion };
}

function callsNamed(calls: readonly CanvasCall[], name: string): readonly CanvasCall[] {
  return calls.filter((call) => call.name === name);
}

function hasArgs(calls: readonly CanvasCall[], name: string, args: readonly unknown[]): boolean {
  return callsNamed(calls, name).some((call) => JSON.stringify(call.args) === JSON.stringify(args));
}

describe('clay room parallax', () => {
  it('moves background and foreground oppositely within the logical-pixel limit', () => {
    const peakTime = 1300 * Math.PI / 2;
    const background = createFakeContext();
    const desk = createFakeContext();

    drawBackground(skinContext(background, peakTime), WIDTH, HEIGHT);
    drawDesk(skinContext(desk, peakTime), 240, 190);

    expect(parallax(peakTime, false)).toBeCloseTo(0.6);
    expect(callsNamed(background.calls, 'translate')[0]?.args).toEqual([0.6, 0]);
    expect(callsNamed(desk.calls, 'translate')[0]?.args).toEqual([-0.6, 0]);
    expect(Math.abs(parallax(9000, false))).toBeLessThanOrEqual(0.6);
  });

  it('freezes parallax and snowfall when reduced motion is requested', () => {
    const first = createFakeContext();
    const second = createFakeContext();

    drawBackground(skinContext(first, 0, true), WIDTH, HEIGHT);
    drawBackground(skinContext(second, 9000, true), WIDTH, HEIGHT);

    expect(first.calls).toEqual(second.calls);
    expect(callsNamed(first.calls, 'translate')[0]?.args).toEqual([0, 0]);
  });
});

describe('clay room background', () => {
  it('draws deterministic wall, floor, snowy window, tree, and glowing bulbs', () => {
    const first = createFakeContext();
    const second = createFakeContext();

    drawBackground(skinContext(first, 2400), WIDTH, HEIGHT);
    drawBackground(skinContext(second, 2400), WIDTH, HEIGHT);

    expect(first.calls).toEqual(second.calls);
    expect(callsNamed(first.calls, 'roundRect').length).toBeGreaterThanOrEqual(7);
    expect(callsNamed(first.calls, 'arc').length).toBeGreaterThanOrEqual(17);
    expect(callsNamed(first.calls, 'set:globalCompositeOperation')).toHaveLength(5);
    expect(callsNamed(first.calls, 'set:filter').length).toBeGreaterThanOrEqual(3);
  });

  it('keeps all tree-light glows within the twelve-pixel radius', () => {
    const fake = createFakeContext();

    drawBackground(skinContext(fake, 0), WIDTH, HEIGHT);

    const additiveGlows = callsNamed(fake.calls, 'set:globalCompositeOperation');
    const glowGradients = callsNamed(fake.calls, 'createRadialGradient').filter((call) => call.args[2] === 0);
    expect(additiveGlows).toHaveLength(5);
    expect(glowGradients).toHaveLength(5);
    expect(glowGradients.every((call) => Number(call.args[5]) <= 12)).toBe(true);
  });

  it('ignores invalid room dimensions', () => {
    const fake = createFakeContext();

    drawBackground(skinContext(fake, 0), 0, HEIGHT);

    expect(fake.calls).toEqual([]);
  });
});

describe('clay room desk', () => {
  it('grounds the desk and gives the monitor an additive screen glow', () => {
    const fake = createFakeContext();

    drawDesk(skinContext(fake, 0), 240, 190);

    expect(callsNamed(fake.calls, 'ellipse').length).toBeGreaterThanOrEqual(3);
    expect(hasArgs(fake.calls, 'createRadialGradient', [258, 173, 0, 258, 173, 11])).toBe(true);
    expect(callsNamed(fake.calls, 'set:globalCompositeOperation')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'stroke').length).toBeGreaterThanOrEqual(7);
  });

  it('ignores a non-finite desk anchor', () => {
    const fake = createFakeContext();

    drawDesk(skinContext(fake, 0), Number.NaN, 190);

    expect(fake.calls).toEqual([]);
  });
});
