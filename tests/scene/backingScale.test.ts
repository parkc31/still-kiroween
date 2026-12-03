import { describe, expect, it } from 'vitest';
import { backingScale } from '../../src/scene/index';

function canvas(devicePixelRatio: number, clientWidth: number) {
  return { clientWidth, ownerDocument: { defaultView: { devicePixelRatio } } } as unknown as HTMLCanvasElement;
}

function webCanvas(devicePixelRatio: number, clientWidth: number) {
  return {
    clientWidth,
    ownerDocument: { defaultView: { devicePixelRatio } },
    closest: () => ({}),
  } as unknown as HTMLCanvasElement;
}

describe('backingScale', () => {
  it('uses the device pixel ratio when the canvas is shown at its logical width', () => {
    expect(backingScale(canvas(2, 480))).toBe(2);
  });

  it('keeps the web demo on its 480px logical backing store at high DPR', () => {
    expect(backingScale(webCanvas(2, 960))).toBe(1);
  });

  it('keeps CSS integer stretching out of the logical backing store', () => {
    expect(backingScale(canvas(2, 960))).toBe(2);
    expect(backingScale(canvas(1, 720))).toBe(1);
  });

  it('never shrinks below the device ratio and caps memory at 4x', () => {
    expect(backingScale(canvas(2, 0))).toBe(2);
    expect(backingScale(canvas(5, 1440))).toBe(4);
  });
});
