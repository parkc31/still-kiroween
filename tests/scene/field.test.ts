import fc from 'fast-check';
import { SCENE_HEIGHT, SCENE_WIDTH } from '../../src/contracts';
import {
  CELL_DITHER,
  CELL_FULL,
  CELL_NONE,
  computeField,
  isContaminated,
  type FieldSource,
} from '../../src/scene/field';

const CELL_SIZE = 4;

function countContaminated(cells: Uint8Array): number {
  return Array.from(cells).filter(isContaminated).length;
}

function source(spread: number): FieldSource {
  return { x: 120, y: 80, spread };
}

describe('computeField', () => {
  it('returns only empty cells when every source has zero spread', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            x: fc.integer({ min: 0, max: SCENE_WIDTH }),
            y: fc.integer({ min: 0, max: SCENE_HEIGHT }),
          }),
          { minLength: 0, maxLength: 8 },
        ),
        (positions) => {
          const field = computeField({
            sources: positions.map(({ x, y }) => ({ x, y, spread: 0 })),
            protectedAreas: [],
            cellSize: CELL_SIZE,
            phase: 3,
            reducedMotion: false,
            final: false,
          });

          expect(Array.from(field.cells).every((cell) => cell === CELL_NONE)).toBe(true);
          expect(field.ratio).toBe(0);
        },
      ),
    );
  });

  it('never contaminates protected cells before the final stage', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        (percent) => {
          const field = computeField({
            sources: [source(percent / 100)],
            protectedAreas: [{ x: 92, y: 52, width: 56, height: 56 }],
            cellSize: CELL_SIZE,
            phase: 1,
            reducedMotion: false,
            final: false,
          });

          for (let row = 13; row < 27; row += 1) {
            for (let column = 23; column < 37; column += 1) {
              const cell = field.cells[row * field.columns + column];
              expect(cell).toBe(CELL_NONE);
            }
          }
        },
      ),
    );
  });

  it('keeps contaminated cell counts monotonic as spread grows at one phase', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 99 }),
        fc.integer({ min: 1, max: 100 }),
        (firstPercent, secondPercent) => {
          const lower = Math.min(firstPercent, secondPercent) / 100;
          const higher = Math.max(firstPercent, secondPercent) / 100;
          const common = {
            protectedAreas: [],
            cellSize: CELL_SIZE,
            phase: 2,
            reducedMotion: false,
            final: false,
          };
          const lowerField = computeField({ ...common, sources: [source(lower)] });
          const higherField = computeField({ ...common, sources: [source(higher)] });

          expect(countContaminated(higherField.cells)).toBeGreaterThanOrEqual(
            countContaminated(lowerField.cells),
          );
        },
      ),
    );
  });

  it('freezes the dither phase when reduced motion is enabled', () => {
    const common = {
      sources: [source(0.35)],
      protectedAreas: [],
      cellSize: CELL_SIZE,
      final: false,
    };

    expect(computeField({ ...common, phase: 0, reducedMotion: true }).cells).toEqual(
      computeField({ ...common, phase: 3, reducedMotion: true }).cells,
    );
  });

  it('allows final-stage contamination through a protected area', () => {
    const field = computeField({
      sources: [{ x: 120, y: 80, spread: 1 }],
      protectedAreas: [{ x: 100, y: 60, width: 40, height: 40 }],
      cellSize: CELL_SIZE,
      phase: 0,
      reducedMotion: false,
      final: true,
    });

    const centerCell = field.cells[20 * field.columns + 30];
    expect(centerCell === CELL_DITHER || centerCell === CELL_FULL).toBe(true);
  });
});
