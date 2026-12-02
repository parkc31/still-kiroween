import type { SkinContext } from '../../../contracts';
import { CLAY_PALETTE } from './palette';
import { ball, blob, pill, softShadow } from './shapes';

const MINI_GHOST = { light: '#fffaf0', dark: '#c9c2bd' } as const;
const GHOST_DARK = { light: '#514b49', dark: '#171313' } as const;
const SILHOUETTE = { light: '#181515', dark: '#030202' } as const;
const MAX_SILHOUETTE_SCALE = 3;

function miniGhostOffset(c: SkinContext): number {
  if (c.reducedMotion || !Number.isFinite(c.t)) return 0;
  return Math.sin(c.t / 500) * 1.2;
}

function safeScale(scale: number): number {
  if (!Number.isFinite(scale) || scale <= 0) return 0;
  return Math.min(MAX_SILHOUETTE_SCALE, scale);
}

export function drawMiniGhost(c: SkinContext, x: number, y: number): void {
  if (![x, y].every(Number.isFinite)) return;
  const offsetY = miniGhostOffset(c);
  const ghostY = y + offsetY;
  softShadow(c.ctx, x, y + 2, 15, 3, 0.2);
  blob(c.ctx, x - 8, ghostY - 19, 16, 16, MINI_GHOST);
  ball(c.ctx, x - 5, ghostY - 4, 3, MINI_GHOST);
  ball(c.ctx, x, ghostY - 3, 3, MINI_GHOST);
  ball(c.ctx, x + 5, ghostY - 4, 3, MINI_GHOST);
  ball(c.ctx, x - 3, ghostY - 12, 1.4, GHOST_DARK);
  ball(c.ctx, x + 3, ghostY - 12, 1.4, GHOST_DARK);
}

function drawSilhouetteLimbs(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  pill(ctx, x - 12 * scale, y - 43 * scale, 7 * scale, 34 * scale, 3.5 * scale, SILHOUETTE);
  pill(ctx, x + 5 * scale, y - 43 * scale, 7 * scale, 34 * scale, 3.5 * scale, SILHOUETTE);
  pill(ctx, x - 6 * scale, y - 18 * scale, 5 * scale, 18 * scale, 2.5 * scale, SILHOUETTE);
  pill(ctx, x + 1 * scale, y - 18 * scale, 5 * scale, 18 * scale, 2.5 * scale, SILHOUETTE);
}

export function drawSilhouette(c: SkinContext, x: number, y: number, scale: number): void {
  if (![x, y].every(Number.isFinite)) return;
  const safe = safeScale(scale);
  if (safe === 0) return;

  softShadow(c.ctx, x, y + safe, 23 * safe, 5 * safe, 0.34);
  drawSilhouetteLimbs(c.ctx, x, y, safe);
  blob(c.ctx, x - 8 * safe, y - 48 * safe, 16 * safe, 34 * safe, SILHOUETTE);
  ball(c.ctx, x, y - 55 * safe, 9 * safe, SILHOUETTE);
  ball(c.ctx, x - 3.2 * safe, y - 56 * safe, 1.2 * safe, CLAY_PALETTE.red);
  ball(c.ctx, x + 3.2 * safe, y - 56 * safe, 1.2 * safe, CLAY_PALETTE.red);
}
