import type { Rect } from './layout';
import type { FieldResult } from './field';

const CORNER_RADIUS = 26;

function overlaps(cell: Rect, area: Rect): boolean {
  return cell.x < area.x + area.width && cell.x + cell.width > area.x
    && cell.y < area.y + area.height && cell.y + cell.height > area.y;
}

/** True when the point lies inside the rectangle with its corners rounded off. */
export function insideRoundedArea(x: number, y: number, area: Rect, radius: number = CORNER_RADIUS): boolean {
  const r = Math.min(radius, area.width / 2, area.height / 2);
  const nearestX = Math.min(Math.max(x, area.x + r), area.x + area.width - r);
  const nearestY = Math.min(Math.max(y, area.y + r), area.y + area.height - r);
  return Math.hypot(x - nearestX, y - nearestY) <= r;
}

/**
 * Rounds the healthy pocket around each character. `field` keeps whole rectangles
 * clear (the contract); the corner cells outside the rounded shape take the
 * state they would have had without protection, so the pocket reads as a soft
 * shape instead of a bright box. Pure: returns a new field, never mutates.
 */
export function roundProtectedCorners(
  field: FieldResult,
  unprotected: FieldResult,
  areas: readonly Rect[],
): FieldResult {
  if (areas.length === 0) return field;
  const cells = Uint8Array.from(field.cells);
  const size = field.cellSize;
  for (let row = 0; row < field.rows; row += 1) {
    for (let column = 0; column < field.columns; column += 1) {
      const index = row * field.columns + column;
      if (cells[index] !== 0) continue;
      const cell = { x: column * size, y: row * size, width: size, height: size };
      const center = { x: cell.x + size / 2, y: cell.y + size / 2 };
      const inside = areas.some((area) => overlaps(cell, area) && insideRoundedArea(center.x, center.y, area));
      const clipped = areas.some((area) => overlaps(cell, area));
      if (clipped && !inside) cells[index] = unprotected.cells[index] ?? 0;
    }
  }
  return { ...field, cells };
}
