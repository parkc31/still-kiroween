import { describe, expect, it } from 'vitest';
import { backingScale } from '../../src/scene/index';

function canvas(devicePixelRatio: number, clientWidth: number) {
  return { clientWidth, ownerDocument: { defaultView: { devicePixelRatio } } } as unknown as HTMLCanvasElement;
}

describe('backingScale', () => {
  it('uses the device pixel ratio when the canvas is shown at its logical width', () => {
    expect(backingScale(canvas(2, 480))).toBe(2);
  });

  it('adds the CSS stretch so a wider scene stays sharp', () => {
    expect(backingScale(canvas(2, 960))).toBe(4);
    expect(backingScale(canvas(1, 720))).toBe(1.5);
  });

  it('never shrinks below the device ratio and caps memory at 4x', () => {
    expect(backingScale(canvas(2, 0))).toBe(2);
    expect(backingScale(canvas(3, 1440))).toBe(4);
  });
});
