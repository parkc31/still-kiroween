import type { SkinContext } from '../../../contracts';
import { softShadow } from '../clay/shapes';
import type { ImageLibrary } from './library';

/** desk.png is 640x360; its legs touch source row 352. Drawn 96 logical px wide at scale 1. */
const DESK_WIDTH = 96;
const SOURCE_WIDTH = 640;
const SOURCE_HEIGHT = 360;
const SOURCE_FLOOR_Y = 352;
const K = DESK_WIDTH / SOURCE_WIDTH;
/** The monitor's mint screen inside desk.png. */
const SCREEN = { x: 321, y: 35, width: 184, height: 96 } as const;

function deskTop(y: number): number {
  return y - SOURCE_FLOOR_Y * K;
}

/** Draws the desk with its legs standing on (x, y). Returns false until the image is ready. */
export function drawDeskImage(c: SkinContext, library: ImageLibrary, x: number, y: number): boolean {
  const image = library.get('desk');
  if (image === null || ![x, y].every(Number.isFinite)) return false;
  softShadow(c.ctx, x, y - 1, DESK_WIDTH * 0.95, 8, 0.28);
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(image, x - DESK_WIDTH / 2, deskTop(y), DESK_WIDTH, SOURCE_HEIGHT * K);
  return true;
}

/** Lights the monitor of a working agent: a mint wash, a rolling scan line, and a soft spill. */
export function drawDeskScreen(c: SkinContext, x: number, y: number, glow: number): void {
  if (![x, y, glow].every(Number.isFinite) || glow <= 0) return;
  const { ctx } = c;
  const left = x - DESK_WIDTH / 2 + SCREEN.x * K;
  const top = deskTop(y) + SCREEN.y * K;
  const width = SCREEN.width * K;
  const height = SCREEN.height * K;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const spill = ctx.createRadialGradient(left + width / 2, top + height / 2, 1, left + width / 2, top + height / 2, width);
  spill.addColorStop(0, `rgba(143, 240, 196, ${0.28 * glow})`);
  spill.addColorStop(1, 'rgba(143, 240, 196, 0)');
  ctx.fillStyle = spill;
  ctx.fillRect(left - width / 2, top - height, width * 2, height * 3);
  ctx.beginPath();
  ctx.roundRect(left + 1, top + 1, width - 2, height - 2, 2.5);
  ctx.clip();
  ctx.fillStyle = `rgba(190, 255, 225, ${0.32 * glow})`;
  ctx.fillRect(left, top, width, height);
  const scan = c.reducedMotion ? height / 2 : (c.t / 14) % height;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.45 * glow})`;
  ctx.fillRect(left, top + scan, width, 1.2);
  ctx.restore();
}
