import { describe, expect, it } from 'vitest';
import { CELL_DITHER, CELL_FULL, CELL_NONE, computeField } from '../../src/scene/field';

const common = {
  sources: [{ x: 60, y: 60, spread: 1 }],
  cellSize: 4,
  phase: 0,
  reducedMotion: true,
  width: 120,
  height: 120,
} as const;

const center = (cells: Uint8Array, columns: number): number => cells[15 * columns + 15] ?? CELL_NONE;

describe('scene protection policy', () => {
  it('contaminates an agent location when the renderer supplies no protected areas', () => {
    const field = computeField({ ...common, protectedAreas: [], final: false });
    expect([CELL_DITHER, CELL_FULL]).toContain(center(field.cells, field.columns));
  });

  it('keeps the field primitive capable of explicit protection for other callers', () => {
    const field = computeField({
      ...common,
      protectedAreas: [{ x: 40, y: 40, width: 40, height: 40 }],
      final: false,
    });
    expect(center(field.cells, field.columns)).toBe(CELL_NONE);
  });

  it('ignores explicit protection during the final collapse', () => {
    const field = computeField({
      ...common,
      protectedAreas: [{ x: 40, y: 40, width: 40, height: 40 }],
      final: true,
    });
    expect([CELL_DITHER, CELL_FULL]).toContain(center(field.cells, field.columns));
  });
});
