import { SCENE_HEIGHT, SCENE_WIDTH } from '../contracts';
import type { Rect } from './layout';

export const CELL_NONE = 0;
export const CELL_WARN = 1;
export const CELL_DITHER = 2;
export const CELL_FULL = 3;

const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const FULL_THRESHOLD = 12;
const WARNING_DISTANCE = 14;
const DISTANCE_Y_SCALE = 1.15;

export interface FieldSource {
  x: number;
  y: number;
  /** Normalized 0..1 haunting spread. */
  spread: number;
}

export interface FieldOptions {
  sources: readonly FieldSource[];
  protectedAreas: readonly Rect[];
  cellSize: number;
  phase: number;
  reducedMotion: boolean;
  final: boolean;
  width?: number;
  height?: number;
}

export interface FieldResult {
  cells: Uint8Array;
  columns: number;
  rows: number;
  cellSize: number;
  ratio: number;
}

/**
 * Builds a deterministic 4×4-cell haunting mask. The ratio counts only
 * dithered and fully haunted cells, not the dark warning fringe.
 */
export function computeField(options: FieldOptions): FieldResult {
  const dimensions = resolveDimensions(options);
  const cells = new Uint8Array(dimensions.columns * dimensions.rows);
  const activeSources = options.sources.filter((source) => normalizedSpread(source.spread) > 0);

  if (activeSources.length === 0) {
    return createResult(cells, dimensions, 0);
  }

  const phase = options.reducedMotion ? 0 : normalizePhase(options.phase);
  let contaminatedCells = 0;

  for (let row = 0; row < dimensions.rows; row += 1) {
    for (let column = 0; column < dimensions.columns; column += 1) {
      const index = row * dimensions.columns + column;
      const cell = cellRect(column, row, dimensions.cellSize);
      if (!options.final && overlapsProtectedArea(cell, options.protectedAreas)) {
        continue;
      }

      const energy = strongestEnergy(cell, activeSources, dimensions.diagonal);
      const state = stateForEnergy(energy, row, column, phase);
      cells[index] = state;
      if (isContaminated(state)) {
        contaminatedCells += 1;
      }
    }
  }

  return createResult(cells, dimensions, contaminatedCells);
}

export function isContaminated(cell: number): boolean {
  return cell === CELL_DITHER || cell === CELL_FULL;
}

interface FieldDimensions {
  width: number;
  height: number;
  cellSize: number;
  columns: number;
  rows: number;
  diagonal: number;
}

function resolveDimensions(options: FieldOptions): FieldDimensions {
  const width = options.width ?? SCENE_WIDTH;
  const height = options.height ?? SCENE_HEIGHT;
  validateDimension('width', width);
  validateDimension('height', height);
  validateDimension('cellSize', options.cellSize);

  const columns = Math.ceil(width / options.cellSize);
  const rows = Math.ceil(height / options.cellSize);
  return {
    width,
    height,
    cellSize: options.cellSize,
    columns,
    rows,
    diagonal: Math.hypot(width, height),
  };
}

function validateDimension(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive finite number`);
  }
}

function cellRect(column: number, row: number, cellSize: number): Rect {
  return {
    x: column * cellSize,
    y: row * cellSize,
    width: cellSize,
    height: cellSize,
  };
}

function overlapsProtectedArea(cell: Rect, protectedAreas: readonly Rect[]): boolean {
  return protectedAreas.some((area) => (
    cell.x < area.x + area.width &&
    cell.x + cell.width > area.x &&
    cell.y < area.y + area.height &&
    cell.y + cell.height > area.y
  ));
}

function strongestEnergy(
  cell: Rect,
  sources: readonly FieldSource[],
  diagonal: number,
): number {
  const x = cell.x + cell.width / 2;
  const y = cell.y + cell.height / 2;
  return sources.reduce((strongest, source) => {
    const radius = normalizedSpread(source.spread) * diagonal;
    const distance = Math.hypot(x - source.x, (y - source.y) * DISTANCE_Y_SCALE);
    return Math.max(strongest, radius - distance);
  }, Number.NEGATIVE_INFINITY);
}

function stateForEnergy(energy: number, row: number, column: number, phase: number): number {
  if (energy >= FULL_THRESHOLD) {
    return CELL_FULL;
  }

  const bayer = BAYER_4X4[(row + phase) % 4]![column % 4]!;
  if (energy >= 0) {
    return bayer < energy * 1.4 ? CELL_DITHER : CELL_NONE;
  }

  if (energy > -WARNING_DISTANCE) {
    return bayer < (energy + WARNING_DISTANCE) * 0.6 ? CELL_WARN : CELL_NONE;
  }

  return CELL_NONE;
}

function normalizedSpread(spread: number): number {
  if (!Number.isFinite(spread)) {
    return 0;
  }

  return Math.min(1, Math.max(0, spread));
}

function normalizePhase(phase: number): number {
  if (!Number.isFinite(phase)) {
    return 0;
  }

  return ((Math.floor(phase) % 4) + 4) % 4;
}

function createResult(
  cells: Uint8Array,
  dimensions: FieldDimensions,
  contaminatedCells: number,
): FieldResult {
  return {
    cells,
    columns: dimensions.columns,
    rows: dimensions.rows,
    cellSize: dimensions.cellSize,
    ratio: contaminatedCells / cells.length,
  };
}
