import type { SkinContext } from '../../src/contracts';
import { drawBadge, glitchLabel } from '../../src/scene/skins/clay/badge';
import { createFakeContext, type CanvasCall, type FakeCanvas } from './fake-context';

const BADGE_X = 90;
const BADGE_Y = 24;

function skinContext(fake: FakeCanvas): SkinContext {
  return { ctx: fake.ctx, t: 1200, reducedMotion: false };
}

function draw(text = 'GPT-5.6 Sol', glitch = 0): FakeCanvas {
  const fake = createFakeContext();
  drawBadge(skinContext(fake), text, BADGE_X, BADGE_Y, glitch);
  return fake;
}

function callsNamed(calls: readonly CanvasCall[], name: string): readonly CanvasCall[] {
  return calls.filter((call) => call.name === name);
}

function renderedLabels(fake: FakeCanvas): readonly string[] {
  return callsNamed(fake.calls, 'fillText').map((call) => String(call.args[0]));
}

describe('clay model badge', () => {
  it('draws the unchanged model name in a grounded purple clay pill', () => {
    const fake = draw();

    expect(renderedLabels(fake)).toEqual(['GPT-5.6 Sol']);
    expect(callsNamed(fake.calls, 'roundRect')).toHaveLength(2);
    expect(callsNamed(fake.calls, 'ellipse')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'set:filter')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'stroke')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'gradient.addColorStop').map((call) => call.args[2])).toEqual(expect.arrayContaining(['#40305d', '#2b2240']));
  });

  it('replaces fixed character positions and adds color echoes as glitch increases', () => {
    const normal = draw('GPT-5.6 Sol', 0);
    const glitched = draw('GPT-5.6 Sol', 1);
    const glitchedLabel = renderedLabels(glitched).at(-1) ?? '';

    expect(renderedLabels(normal)).toEqual(['GPT-5.6 Sol']);
    expect(renderedLabels(glitched)).toHaveLength(3);
    expect(glitchedLabel).toMatch(/[▒░▓]/u);
    expect(glitchedLabel).toBe(glitchLabel('GPT-5.6 Sol', 1));
    expect(callsNamed(glitched.calls, 'set:globalAlpha').some((call) => call.args[0] === 0.35)).toBe(true);
  });

  it('is deterministic and clamps invalid glitch amounts', () => {
    expect(draw('Luna Pro', 0.65).calls).toEqual(draw('Luna Pro', 0.65).calls);
    expect(draw('Luna Pro', -1).calls).toEqual(draw('Luna Pro', 0).calls);
    expect(draw('Luna Pro', 2).calls).toEqual(draw('Luna Pro', 1).calls);
    expect(draw('Luna Pro', Number.NaN).calls).toEqual(draw('Luna Pro', 0).calls);
  });

  it('normalizes empty and overlong labels to bounded readable text', () => {
    expect(renderedLabels(draw('   '))).toEqual(['Unknown']);
    const label = renderedLabels(draw('A model name that is much too long for a compact badge')).at(-1) ?? '';
    expect(label).toHaveLength(24);
    expect(label.endsWith('…')).toBe(true);
  });

  it('ignores non-finite anchors', () => {
    const fake = createFakeContext();

    drawBadge(skinContext(fake), 'Terra', Number.NaN, BADGE_Y, 0);

    expect(fake.calls).toEqual([]);
  });
});
