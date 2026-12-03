import type { Skin } from '../contracts';
import { CELL_NONE, CELL_WARN, type FieldResult } from './field';

const DITHER_WIDTH = 240;
const DITHER_HEIGHT = 150;
const LOGICAL_WIDTH = 480;
const LOGICAL_HEIGHT = 300;
const DITHER_REFRESH_MS = 83;
const CAPTURE_DELAY_RENDERS = 2;
const WARNING_ALPHA = 64;
const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
const HEX_COLOR = /^#([0-9a-f]{6})$/i;
const IS_LITTLE_ENDIAN = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 0x04;

export type HorrorTone = 0 | 1 | 2 | 3;

interface HorrorSurface {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
  readonly captureCanvas: HTMLCanvasElement;
  readonly captureContext: CanvasRenderingContext2D;
  readonly output: ImageData;
  readonly pixels: Uint32Array;
  readonly cellMask: Uint8Array;
  readonly pendingMask: Uint8Array;
  readonly fieldSnapshot: Uint8Array;
  readonly fieldColumns: number;
  readonly fieldRows: number;
  readonly fieldCellSize: number;
  hasOutput: boolean;
  hasPendingCapture: boolean;
  renderSequence: number;
  pendingCaptureSequence: number;
  lastRefreshMs: number;
  lastHauntKey: string;
}

export interface HorrorDitherOptions {
  readonly field: FieldResult;
  readonly horror: Skin['horror'];
  readonly elapsedMs: number;
  readonly hauntKey: string;
  readonly isCellVisible?: (column: number, row: number) => boolean;
}

const surfaceCache = new WeakMap<HTMLCanvasElement, HorrorSurface>();

/** Resolves every source pixel to one of the four fixed horror palette tones. */
export function quantizeHorror(red: number, green: number, blue: number, x: number, y: number): HorrorTone {
  const r = clampByte(red);
  const g = clampByte(green);
  const b = clampByte(blue);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const contrasted = clamp01((luminance * luminance - 0.5) * 1.5 + 0.5);
  const value = contrasted * 3;
  const base = Math.floor(value);
  const threshold = (bayerAt(x, y) + 0.5) / 16;
  return Math.min(3, base + (value - base > threshold ? 1 : 0)) as HorrorTone;
}

/**
 * Recalculates the 240×150 dither at 12fps or on field/haunt changes.
 * Capture and readback are split across frames; other frames only draw the cache.
 */
export function drawHorrorDither(
  ctx: CanvasRenderingContext2D,
  options: HorrorDitherOptions,
): boolean {
  const surface = horrorSurfaceFor(ctx, options.field);
  const palette = packedPalette(options.horror);
  const sourceCanvas = ctx.canvas;
  if (surface === null || palette === null || sourceCanvas === undefined) return false;

  const elapsedMs = normalizedTime(options.elapsedMs);
  surface.renderSequence += 1;
  buildCellMask(surface.cellMask, options);
  resolvePendingCapture(surface, options.field, palette);

  const fieldChanged = hasFieldChanged(surface.fieldSnapshot, options.field.cells);
  const hauntChanged = surface.lastHauntKey !== options.hauntKey;
  const refreshDue = !surface.hasOutput || elapsedMs < surface.lastRefreshMs
    || elapsedMs - surface.lastRefreshMs >= DITHER_REFRESH_MS;
  if (!surface.hasPendingCapture && (fieldChanged || hauntChanged || refreshDue)) {
    captureDitherSource(surface, sourceCanvas);
    surface.pendingMask.set(surface.cellMask);
    surface.fieldSnapshot.set(options.field.cells);
    surface.lastRefreshMs = elapsedMs;
    surface.lastHauntKey = options.hauntKey;
  }

  if (!surface.hasOutput) return false;
  drawCachedDither(ctx, surface.canvas);
  return true;
}

export function packRgba(red: number, green: number, blue: number, alpha: number): number {
  const r = clampByte(red);
  const g = clampByte(green);
  const b = clampByte(blue);
  const a = clampByte(alpha);
  return IS_LITTLE_ENDIAN
    ? (r | (g << 8) | (b << 16) | (a << 24)) >>> 0
    : (a | (b << 8) | (g << 16) | (r << 24)) >>> 0;
}

function buildCellMask(mask: Uint8Array, options: HorrorDitherOptions): void {
  const { field, isCellVisible } = options;
  if (isCellVisible === undefined) {
    mask.set(field.cells);
    return;
  }
  for (let row = 0; row < field.rows; row += 1) {
    for (let column = 0; column < field.columns; column += 1) {
      const index = row * field.columns + column;
      const cell = field.cells[index] ?? CELL_NONE;
      mask[index] = cell !== CELL_NONE && isCellVisible(column, row) ? cell : CELL_NONE;
    }
  }
}

function captureDitherSource(
  surface: HorrorSurface,
  sourceCanvas: HTMLCanvasElement,
): void {
  surface.captureContext.imageSmoothingEnabled = true;
  surface.captureContext.drawImage(
    sourceCanvas,
    0,
    0,
    sourceCanvas.width,
    sourceCanvas.height,
    0,
    0,
    DITHER_WIDTH,
    DITHER_HEIGHT,
  );
  surface.hasPendingCapture = true;
  surface.pendingCaptureSequence = surface.renderSequence;
}

function resolvePendingCapture(
  surface: HorrorSurface,
  field: FieldResult,
  palette: readonly number[],
): void {
  if (
    !surface.hasPendingCapture
    || surface.renderSequence - surface.pendingCaptureSequence < CAPTURE_DELAY_RENDERS
  ) return;
  const source = surface.captureContext.getImageData(0, 0, DITHER_WIDTH, DITHER_HEIGHT).data;
  writeDitherPixels(source, surface.pixels, field, surface.pendingMask, palette);
  surface.context.putImageData(surface.output, 0, 0);
  surface.hasOutput = true;
  surface.hasPendingCapture = false;
}

function writeDitherPixels(
  source: Uint8ClampedArray,
  output: Uint32Array,
  field: FieldResult,
  cellMask: Uint8Array,
  palette: readonly number[],
): void {
  for (let y = 0; y < DITHER_HEIGHT; y += 1) {
    for (let x = 0; x < DITHER_WIDTH; x += 1) {
      const index = y * DITHER_WIDTH + x;
      const fieldColumn = Math.floor((x * LOGICAL_WIDTH / DITHER_WIDTH) / field.cellSize);
      const fieldRow = Math.floor((y * LOGICAL_HEIGHT / DITHER_HEIGHT) / field.cellSize);
      const cell = cellMask[fieldRow * field.columns + fieldColumn] ?? CELL_NONE;
      if (cell === CELL_NONE) {
        output[index] = 0;
      } else if (cell === CELL_WARN) {
        output[index] = packRgba(0, 0, 0, WARNING_ALPHA);
      } else {
        output[index] = quantizedPixel(source, index, x, y, palette);
      }
    }
  }
}

function quantizedPixel(
  source: Uint8ClampedArray,
  index: number,
  x: number,
  y: number,
  palette: readonly number[],
): number {
  const offset = index * 4;
  const tone = quantizeHorror(
    source[offset] ?? 0,
    source[offset + 1] ?? 0,
    source[offset + 2] ?? 0,
    x,
    y,
  );
  return palette[tone]!;
}

function drawCachedDither(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, 0, 0, DITHER_WIDTH, DITHER_HEIGHT, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.restore();
}

function horrorSurfaceFor(ctx: CanvasRenderingContext2D, field: FieldResult): HorrorSurface | null {
  const canvas = ctx.canvas;
  const document = canvas?.ownerDocument;
  if (canvas === undefined || document === undefined) return null;
  const cached = surfaceCache.get(canvas);
  if (cached !== undefined && hasMatchingGeometry(cached, field)) return cached;

  const outputCanvas = document.createElement('canvas');
  const captureCanvas = document.createElement('canvas');
  for (const offscreen of [outputCanvas, captureCanvas]) {
    offscreen.width = DITHER_WIDTH;
    offscreen.height = DITHER_HEIGHT;
  }
  const context = outputCanvas.getContext('2d');
  const captureContext = captureCanvas.getContext('2d', { willReadFrequently: true });
  if (context === null || captureContext === null) return null;
  const output = context.createImageData(DITHER_WIDTH, DITHER_HEIGHT);
  const surface: HorrorSurface = {
    canvas: outputCanvas,
    context,
    captureCanvas,
    captureContext,
    output,
    pixels: new Uint32Array(output.data.buffer),
    cellMask: new Uint8Array(field.cells.length),
    pendingMask: new Uint8Array(field.cells.length),
    fieldSnapshot: new Uint8Array(field.cells.length),
    fieldColumns: field.columns,
    fieldRows: field.rows,
    fieldCellSize: field.cellSize,
    hasOutput: false,
    hasPendingCapture: false,
    renderSequence: 0,
    pendingCaptureSequence: 0,
    lastRefreshMs: 0,
    lastHauntKey: '',
  };
  surfaceCache.set(canvas, surface);
  return surface;
}

function hasMatchingGeometry(surface: HorrorSurface, field: FieldResult): boolean {
  return surface.fieldSnapshot.length === field.cells.length
    && surface.fieldColumns === field.columns
    && surface.fieldRows === field.rows
    && surface.fieldCellSize === field.cellSize;
}

function hasFieldChanged(snapshot: Uint8Array, current: Uint8Array): boolean {
  if (snapshot.length !== current.length) return true;
  for (let index = 0; index < current.length; index += 1) {
    if (snapshot[index] !== current[index]) return true;
  }
  return false;
}

function packedPalette(horror: Skin['horror']): readonly number[] | null {
  const colors = horror.levels.map(parseHexColor);
  return colors.every((color): color is number => color !== null) ? colors : null;
}

function parseHexColor(color: string): number | null {
  const value = HEX_COLOR.exec(color)?.[1];
  if (value === undefined) return null;
  return packRgba(
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
    255,
  );
}

function bayerAt(x: number, y: number): number {
  const column = ((Math.floor(x) % 4) + 4) % 4;
  const row = ((Math.floor(y) % 4) + 4) % 4;
  return BAYER_4X4[row * 4 + column]!;
}

function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(255, Math.max(0, Math.round(value)));
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function normalizedTime(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}
