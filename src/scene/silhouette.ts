import { CELL_DITHER, CELL_FULL, type FieldResult } from './field';
import type { Point } from './layout';

const MINIMUM_SPREAD = 0.15;
const SILHOUETTE_WIDTH = 16;
const SILHOUETTE_HEIGHT = 44;

export interface SilhouetteSource {
  id: string;
  position: Point;
  spread: number;
  /** The first possessed agent's head position, if the ghost possesses one. */
  target: Point | null;
}

export interface SilhouetteOptions {
  phase: number;
  reducedMotion: boolean;
}

export interface Silhouette {
  sourceId: string;
  position: Point;
  scale: number;
  visibility: number;
}

/**
 * Calculates a silhouette moving from a haunted prop towards its first
 * possessed agent. Ghosts without a target remain absent from the room.
 */
export function silhouetteAt(
  source: SilhouetteSource,
  options: SilhouetteOptions,
): Silhouette | null {
  const spread = normalizedSpread(source.spread);
  if (spread < MINIMUM_SPREAD || source.target === null) {
    return null;
  }

  const position = interpolate(source.position, source.target, spread);
  return {
    sourceId: source.id,
    position,
    scale: 0.55 + spread * 0.45,
    visibility: visibleRatio(spread, options),
  };
}

/**
 * Returns a cell-aligned silhouette mask clipped to dithered and fully
 * haunted field cells. A one means the renderer may reveal the silhouette.
 */
export function silhouetteMask(
  silhouette: Silhouette | null,
  field: FieldResult,
): Uint8Array {
  const mask = new Uint8Array(field.cells.length);
  if (silhouette === null || silhouette.visibility <= 0) {
    return mask;
  }

  for (let row = 0; row < field.rows; row += 1) {
    for (let column = 0; column < field.columns; column += 1) {
      const index = row * field.columns + column;
      const fieldCell = field.cells[index];
      if (!isHaunted(fieldCell) || !isInsideSilhouette(column, row, field.cellSize, silhouette)) {
        continue;
      }
      mask[index] = 1;
    }
  }

  return mask;
}

function interpolate(from: Point, to: Point, progress: number): Point {
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
  };
}

function visibleRatio(spread: number, options: SilhouetteOptions): number {
  if (options.reducedMotion) {
    return spread;
  }

  const phase = Number.isFinite(options.phase) ? options.phase : 0;
  const flicker = 0.7 + 0.3 * ((Math.sin(phase * Math.PI * 2) + 1) / 2);
  return spread * flicker;
}

function isInsideSilhouette(
  column: number,
  row: number,
  cellSize: number,
  silhouette: Silhouette,
): boolean {
  const centerX = (column + 0.5) * cellSize;
  const centerY = (row + 0.5) * cellSize;
  const halfWidth = (SILHOUETTE_WIDTH * silhouette.scale) / 2;
  const halfHeight = (SILHOUETTE_HEIGHT * silhouette.scale) / 2;
  const normalizedX = (centerX - silhouette.position.x) / halfWidth;
  const normalizedY = (centerY - silhouette.position.y) / halfHeight;

  return normalizedX * normalizedX + normalizedY * normalizedY <= 1;
}

function isHaunted(cell: number | undefined): boolean {
  return cell === CELL_DITHER || cell === CELL_FULL;
}

function normalizedSpread(spread: number): number {
  if (!Number.isFinite(spread)) {
    return 0;
  }

  return Math.min(1, Math.max(0, spread));
}
