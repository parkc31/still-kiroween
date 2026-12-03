import { CLAY_PALETTE, HORROR_PALETTE } from '../../src/scene/skins/clay/palette';
import { ball, blob, glow, pill, rimLight, softShadow } from '../../src/scene/skins/clay/shapes';
import { createFakeContext, type CanvasCall } from './fake-context';

function callsNamed(calls: readonly CanvasCall[], name: string): readonly CanvasCall[] {
  return calls.filter((call) => call.name === name);
}

describe('clay palette', () => {
  it('uses the agreed four horror levels and accent', () => {
    expect(HORROR_PALETTE).toEqual({
      levels: ['#0a0706', '#2b1312', '#4b4429', '#cbb89a'],
      accent: '#b0101a',
    });
  });
});

describe('clay base shapes', () => {
  it('draws deterministically for the same inputs', () => {
    const first = createFakeContext();
    const second = createFakeContext();

    blob(first.ctx, 4, 8, 40, 30, CLAY_PALETTE.tree);
    pill(first.ctx, 50, 12, 36, 18, 8, CLAY_PALETTE.desk);
    ball(first.ctx, 105, 24, 12, CLAY_PALETTE.gold);
    blob(second.ctx, 4, 8, 40, 30, CLAY_PALETTE.tree);
    pill(second.ctx, 50, 12, 36, 18, 8, CLAY_PALETTE.desk);
    ball(second.ctx, 105, 24, 12, CLAY_PALETTE.gold);

    expect(first.calls).toEqual(second.calls);
  });

  it('lights each shape from the upper left and fills a closed path', () => {
    const fake = createFakeContext();

    ball(fake.ctx, 20, 20, 10, CLAY_PALETTE.red);
    pill(fake.ctx, 40, 10, 30, 20, 20, CLAY_PALETTE.blue);
    blob(fake.ctx, 80, 10, 32, 24, CLAY_PALETTE.tree);

    const gradients = callsNamed(fake.calls, 'createRadialGradient');
    expect(gradients).toHaveLength(3);
    expect(gradients[0]?.args.slice(0, 2)).toEqual([13, 12]);
    expect(callsNamed(fake.calls, 'closePath')).toHaveLength(6);
    expect(callsNamed(fake.calls, 'fill')).toHaveLength(6);
    expect(callsNamed(fake.calls, 'stroke')).toHaveLength(3);
    expect(callsNamed(fake.calls, 'set:lineWidth').every((call) => call.args[0] === 1)).toBe(true);
  });

  it('ignores shapes without a positive area', () => {
    const fake = createFakeContext();

    ball(fake.ctx, 0, 0, -1, CLAY_PALETTE.red);
    pill(fake.ctx, 0, 0, 0, 10, 2, CLAY_PALETTE.red);
    blob(fake.ctx, 0, 0, 10, Number.NaN, CLAY_PALETTE.red);

    expect(fake.calls).toEqual([]);
  });
});

describe('clay depth effects', () => {
  it('draws a soft grounded ellipse and restores canvas state', () => {
    const fake = createFakeContext();

    softShadow(fake.ctx, 40, 60, 30, 8, 4);

    expect(callsNamed(fake.calls, 'ellipse')[0]?.args).toEqual([40, 60, 15, 4, 0, 0, Math.PI * 2]);
    expect(callsNamed(fake.calls, 'set:globalAlpha')[0]?.args).toEqual([1]);
    expect(callsNamed(fake.calls, 'set:filter')[0]?.args).toEqual(['blur(2.8px)']);
    expect(callsNamed(fake.calls, 'save')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'restore')).toHaveLength(1);
  });

  it('centralizes the one-pixel warm rim treatment', () => {
    const fake = createFakeContext();

    rimLight(fake.ctx, (ctx) => {
      ctx.beginPath();
      ctx.arc(10, 10, 5, 0, Math.PI * 2);
    }, 0.4);

    expect(callsNamed(fake.calls, 'translate')[0]?.args).toEqual([0.65, 0.65]);
    expect(callsNamed(fake.calls, 'set:lineWidth')[0]?.args).toEqual([1]);
    expect(callsNamed(fake.calls, 'set:strokeStyle')[0]?.args).toEqual(['#ffe8c7']);
    expect(callsNamed(fake.calls, 'stroke')).toHaveLength(1);
  });

  it('caps additive glow at twelve logical pixels', () => {
    const fake = createFakeContext();

    glow(fake.ctx, 20, 30, 40, '#ff8a80');

    expect(callsNamed(fake.calls, 'createRadialGradient')[0]?.args).toEqual([20, 30, 0, 20, 30, 12]);
    expect(callsNamed(fake.calls, 'set:globalCompositeOperation')[0]?.args).toEqual(['lighter']);
    expect(callsNamed(fake.calls, 'arc')[0]?.args).toEqual([20, 30, 12, 0, Math.PI * 2]);
    expect(callsNamed(fake.calls, 'save')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'restore')).toHaveLength(1);
  });
});
