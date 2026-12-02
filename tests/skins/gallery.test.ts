import { describe, expect, it } from 'vitest';
import { horrorColor, isInsideRoundedProtection } from '../../src/scene/skins/clay/gallery';
import { HORROR_PALETTE } from '../../src/scene/skins/clay/palette';

describe('clay skin gallery horror preview', () => {
  it('preserves warning red as the horror accent', () => {
    expect(horrorColor(220, 35, 42, 0.2, 3)).toBe(HORROR_PALETTE.accent);
  });

  it('maps neutral pixels into the fixed four-level palette', () => {
    const rendered = [
      horrorColor(8, 8, 8, 0, 0),
      horrorColor(82, 82, 82, 0.2, 4),
      horrorColor(154, 154, 154, 0.5, 8),
      horrorColor(245, 245, 245, 1, 15),
    ];

    expect(rendered.every((color) => HORROR_PALETTE.levels.includes(color))).toBe(true);
    expect(new Set(rendered).size).toBeGreaterThanOrEqual(3);
  });

  it('raises the upper spotlight to bone-white while keeping unlit rot dark', () => {
    const unlit = horrorColor(150, 150, 150, 0, 8);
    const spotlighted = horrorColor(150, 150, 150, 1, 8);

    expect(HORROR_PALETTE.levels.indexOf(spotlighted)).toBeGreaterThan(HORROR_PALETTE.levels.indexOf(unlit));
    expect(spotlighted).toBe(HORROR_PALETTE.levels[3]);
  });

  it('is deterministic for the same sampled cell', () => {
    const first = horrorColor(118, 103, 92, 0.64, 11);
    const second = horrorColor(118, 103, 92, 0.64, 11);

    expect(second).toBe(first);
  });

  it('protects agents with rounded corners instead of rectangular cutouts', () => {
    const area = { x: 10, y: 20, width: 80, height: 140, radius: 30 } as const;

    expect(isInsideRoundedProtection(50, 90, area)).toBe(true);
    expect(isInsideRoundedProtection(10, 20, area)).toBe(false);
    expect(isInsideRoundedProtection(20, 30, area)).toBe(true);
    expect(isInsideRoundedProtection(5, 90, area)).toBe(false);
  });
});
