import { describe, expect, it } from 'vitest';
import { CELL_FULL, CELL_NONE, type FieldResult } from '../../src/scene/field';
import { insideRoundedArea, roundProtectedCorners } from '../../src/scene/protection';

const AREA = { x: 40, y: 40, width: 40, height: 40 };

function field(cells: readonly number[]): FieldResult {
  return { cells: Uint8Array.from(cells), columns: 30, rows: 30, cellSize: 4, ratio: 0 };
}

describe('roundProtectedCorners', () => {
  it('treats the middle of the area as inside and a sharp corner as outside', () => {
    expect(insideRoundedArea(60, 60, AREA)).toBe(true);
    expect(insideRoundedArea(41, 41, AREA)).toBe(false);
    expect(insideRoundedArea(60, 41, AREA)).toBe(true);
  });

  it('hands corner cells back to the unprotected field and keeps the middle clear', () => {
    const open = field(new Array(900).fill(CELL_FULL));
    const protectedField = field(new Array(900).fill(CELL_NONE));
    const rounded = roundProtectedCorners(protectedField, open, [AREA]);
    const at = (column: number, row: number) => rounded.cells[row * 30 + column];
    expect(at(10, 10)).toBe(CELL_FULL);
    expect(at(14, 14)).toBe(CELL_NONE);
    expect(at(15, 10)).toBe(CELL_NONE);
  });

  it('does not touch cells outside every protected area and does not mutate its input', () => {
    const open = field(new Array(900).fill(CELL_FULL));
    const protectedField = field(new Array(900).fill(CELL_NONE));
    const rounded = roundProtectedCorners(protectedField, open, [AREA]);
    expect(rounded.cells[0]).toBe(CELL_NONE);
    expect(protectedField.cells.every((cell) => cell === CELL_NONE)).toBe(true);
    expect(roundProtectedCorners(protectedField, open, [])).toBe(protectedField);
  });
});
