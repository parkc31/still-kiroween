import {
  GLITCH_OFFSET,
  glitchAt,
  glitchBadgeText,
  type GlitchFrame,
} from '../../src/scene/glitch';

const activeFrame: GlitchFrame = {
  active: true,
  redOffset: GLITCH_OFFSET,
  cyanOffset: -GLITCH_OFFSET,
  corruptBadge: true,
  darkenFrame: false,
};

describe('glitchAt', () => {
  it('applies fixed chromatic offsets only during a non-reduced final stage', () => {
    expect(glitchAt({ final: false, reducedMotion: false, phase: 4, seed: 12 })).toEqual({
      active: false,
      redOffset: 0,
      cyanOffset: 0,
      corruptBadge: false,
      darkenFrame: false,
    });
    expect(glitchAt({ final: true, reducedMotion: true, phase: 4, seed: 12 })).toEqual({
      active: false,
      redOffset: 0,
      cyanOffset: 0,
      corruptBadge: false,
      darkenFrame: false,
    });
    expect(glitchAt({ final: true, reducedMotion: false, phase: 4, seed: 12 })).toMatchObject({
      active: true,
      redOffset: GLITCH_OFFSET,
      cyanOffset: -GLITCH_OFFSET,
    });
  });

  it('returns the same effect for the same seed and phase', () => {
    const options = { final: true, reducedMotion: false, phase: 19, seed: 42 };

    expect(glitchAt(options)).toEqual(glitchAt(options));
  });

  it('corrupts exactly one badge glyph with a deterministic block glyph', () => {
    const original = 'GPT-5.6 Sol';
    const first = glitchBadgeText(original, activeFrame, 42);
    const second = glitchBadgeText(original, activeFrame, 42);

    expect(first).toBe(second);
    expect(Array.from(first)).toHaveLength(Array.from(original).length);
    expect(Array.from(first).filter((character) => '▒░▓'.includes(character))).toHaveLength(1);
    expect(glitchBadgeText(original, { ...activeFrame, corruptBadge: false }, 42)).toBe(original);
  });
});
