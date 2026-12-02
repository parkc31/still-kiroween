import {
  silhouetteAt,
  silhouetteMask,
  type SilhouetteSource,
} from '../../src/scene/silhouette';
import {
  CELL_DITHER,
  CELL_FULL,
  CELL_NONE,
  CELL_WARN,
  type FieldResult,
} from '../../src/scene/field';

const source: SilhouetteSource = {
  id: 'ghost-rule',
  position: { x: 40, y: 40 },
  spread: 0.5,
  target: { x: 200, y: 160 },
};

function field(cells: number[]): FieldResult {
  return {
    cells: Uint8Array.from(cells),
    columns: 4,
    rows: 4,
    cellSize: 10,
    ratio: 0,
  };
}

describe('silhouetteAt', () => {
  it('appears at the spread-proportional position between a prop and first target', () => {
    const silhouette = silhouetteAt(source, { phase: 0, reducedMotion: false });

    expect(silhouette).toMatchObject({
      sourceId: 'ghost-rule',
      position: { x: 120, y: 100 },
      scale: 0.775,
    });
    expect(silhouette?.visibility).toBeCloseTo(0.425);
  });

  it('does not appear below the minimum spread or without a possessed target', () => {
    expect(silhouetteAt({ ...source, spread: 0.149 }, { phase: 0, reducedMotion: false })).toBeNull();
    expect(silhouetteAt({ ...source, target: null }, { phase: 0, reducedMotion: false })).toBeNull();
  });

  it('uses a stable visibility ratio when reduced motion is enabled', () => {
    const first = silhouetteAt(source, { phase: 0, reducedMotion: true });
    const second = silhouetteAt(source, { phase: 0.75, reducedMotion: true });

    expect(first?.visibility).toBe(0.5);
    expect(second?.visibility).toBe(0.5);
  });
});

describe('silhouetteMask', () => {
  it('reveals silhouette cells only where the field is dithered or fully haunted', () => {
    const silhouette = silhouetteAt({
      ...source,
      position: { x: 15, y: 15 },
      target: { x: 15, y: 15 },
      spread: 1,
    }, { phase: 0, reducedMotion: true });
    const mask = silhouetteMask(silhouette, field([
      CELL_NONE, CELL_WARN, CELL_DITHER, CELL_FULL,
      CELL_FULL, CELL_DITHER, CELL_WARN, CELL_NONE,
      CELL_WARN, CELL_FULL, CELL_DITHER, CELL_NONE,
      CELL_NONE, CELL_WARN, CELL_NONE, CELL_FULL,
    ]));

    expect(mask[5]).toBe(1);
    expect(mask[9]).toBe(1);
    expect(mask[0]).toBe(0);
    expect(mask[1]).toBe(0);
    expect(mask[10]).toBe(0);
  });

  it('returns an empty mask when no silhouette can be drawn', () => {
    const result = silhouetteMask(null, field(Array(16).fill(CELL_FULL)));

    expect(Array.from(result)).toEqual(Array(16).fill(0));
  });
});
