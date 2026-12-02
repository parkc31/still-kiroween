import type { PropKind, SkinContext, Stage } from '../../../contracts';
import { CLAY_PALETTE } from '../clay/palette';
import { ball, glow, softShadow } from '../clay/shapes';
import type { AssetName, ImageLibrary } from './library';

const SOURCE_SCALE = 0.25;
const PROP_SIZE = 192 * SOURCE_SCALE;
const PROP_ASSETS: Readonly<Record<PropKind, AssetName>> = {
  scroll: 'prop-scroll',
  board: 'prop-board',
  clock: 'prop-clock',
};
const STAGE_FILTERS: Readonly<Record<Stage, string>> = {
  cute: 'none',
  suspicious: 'saturate(0.5) sepia(0.3) brightness(0.88)',
  scary: 'grayscale(1) brightness(0.62) contrast(0.92)',
};
/** The desk slab top sits 173 source pixels below the image top. */
const DESK_SLAB_TOP = 173 * SOURCE_SCALE;
/** Slab top sits just under the seated mascots' feet so they work behind the monitor. */
const DESK_RAISE = 14;
const DESK_SCALE = 0.9;
const DESK_WIDTH = 640 * SOURCE_SCALE * DESK_SCALE;
const DESK_HEIGHT = 360 * SOURCE_SCALE * DESK_SCALE;
/** Silhouette art: 520px figure inside a 240x560 canvas, feet at y=540. */
const SIL_WIDTH = 240;
const SIL_HEIGHT = 560;
const SIL_FEET_Y = 540;
const SIL_CENTER_X = 120;
const SIL_FIGURE_HEIGHT = 520;
const SIL_LOGICAL_HEIGHT = 66;
const MAX_SIL_SCALE = 3;

export function drawBackgroundImage(c: SkinContext, library: ImageLibrary, w: number, h: number): boolean {
  const image = library.get('bg-room');
  if (image === null || ![w, h].every((n) => Number.isFinite(n) && n > 0)) return false;
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(image, 0, 0, w, h);
  return true;
}

function drawStaged(c: SkinContext, image: CanvasImageSource, x: number, y: number, stage: Stage | null): void {
  c.ctx.save();
  const filter = STAGE_FILTERS[stage ?? 'cute'];
  if (filter !== 'none') c.ctx.filter = filter;
  c.ctx.drawImage(image, x - PROP_SIZE / 2, y - PROP_SIZE * 0.78, PROP_SIZE, PROP_SIZE);
  c.ctx.restore();
}

function drawRestoredSparkle(c: SkinContext, x: number, y: number, progress: number): void {
  const sparkle = Math.sin(progress * Math.PI);
  if (sparkle <= 0.001) return;
  c.ctx.save();
  c.ctx.globalAlpha = sparkle;
  glow(c.ctx, x + 12, y - 31, 9, 'rgba(255, 240, 168, 0.65)');
  ball(c.ctx, x + 12, y - 31, 2.2, CLAY_PALETTE.gold);
  ball(c.ctx, x - 14, y - 18, 1.6, CLAY_PALETTE.gold);
  c.ctx.restore();
}

export function drawPropImage(
  c: SkinContext,
  library: ImageLibrary,
  kind: PropKind,
  x: number,
  y: number,
  stage: Stage | null,
  exorcise: number,
): boolean {
  const image = library.get(PROP_ASSETS[kind]);
  if (image === null || ![x, y].every(Number.isFinite)) return false;
  const progress = Number.isFinite(exorcise) ? Math.min(1, Math.max(0, exorcise)) : 0;

  softShadow(c.ctx, x + 9, y - 12, 38, 24, 0.34);
  softShadow(c.ctx, x + 1, y + 3, 30, 6, 0.3);
  drawStaged(c, image, x, y, stage);
  if (progress > 0) {
    c.ctx.save();
    c.ctx.globalAlpha = progress;
    drawStaged(c, image, x, y, 'cute');
    c.ctx.restore();
    drawRestoredSparkle(c, x, y, progress);
  }
  return true;
}

export function drawDeskImage(c: SkinContext, library: ImageLibrary, x: number, y: number): boolean {
  const image = library.get('desk');
  if (image === null || ![x, y].every(Number.isFinite)) return false;
  softShadow(c.ctx, x, y + 30, DESK_WIDTH * 0.95, 12, 0.3);
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(image, x - DESK_WIDTH / 2, y - DESK_RAISE - DESK_SLAB_TOP * DESK_SCALE, DESK_WIDTH, DESK_HEIGHT);
  return true;
}

export function drawSilhouetteImage(
  c: SkinContext,
  library: ImageLibrary,
  x: number,
  y: number,
  scale: number,
): boolean {
  const image = library.get('silhouette');
  if (image === null || ![x, y, scale].every(Number.isFinite) || scale <= 0) return false;
  const k = (SIL_LOGICAL_HEIGHT * Math.min(MAX_SIL_SCALE, scale)) / SIL_FIGURE_HEIGHT;
  c.ctx.drawImage(image, x - SIL_CENTER_X * k, y - SIL_FEET_Y * k, SIL_WIDTH * k, SIL_HEIGHT * k);
  return true;
}

export function drawMiniGhostImage(c: SkinContext, library: ImageLibrary, x: number, y: number): boolean {
  const image = library.get('mini-ghost');
  if (image === null || ![x, y].every(Number.isFinite)) return false;
  const bob = c.reducedMotion || !Number.isFinite(c.t) ? 0 : Math.sin(c.t / 500) * 1.2;
  softShadow(c.ctx, x, y + 2, 15, 3, 0.2);
  c.ctx.drawImage(image, x - 16, y - 28 + bob, 32, 32);
  return true;
}
