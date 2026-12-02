import type { SkinContext } from '../../../contracts';
import { CLAY_PALETTE } from './palette';
import { ball, blob, glow, pill, softShadow } from './shapes';

const PARALLAX_DISTANCE = 0.6;
const PARALLAX_PERIOD = 1300;
const WINDOW_WIDTH = 104;
const WINDOW_HEIGHT = 82;
const FLOOR_RATIO = 0.64;

const SNOWFLAKES = [
  { x: 0.12, y: 0.18, speed: 0.004 },
  { x: 0.28, y: 0.62, speed: 0.006 },
  { x: 0.43, y: 0.34, speed: 0.005 },
  { x: 0.58, y: 0.78, speed: 0.0045 },
  { x: 0.72, y: 0.24, speed: 0.0065 },
  { x: 0.87, y: 0.53, speed: 0.0055 },
] as const;

const BULBS = [
  { x: -18, y: -50, colors: CLAY_PALETTE.red },
  { x: 16, y: -34, colors: CLAY_PALETTE.blue },
  { x: -28, y: -17, colors: CLAY_PALETTE.gold },
  { x: 25, y: 2, colors: CLAY_PALETTE.red },
] as const;

export function parallax(time: number, reducedMotion: boolean): number {
  if (reducedMotion || !Number.isFinite(time)) return 0;
  return PARALLAX_DISTANCE * Math.sin(time / PARALLAX_PERIOD);
}

function drawRoomSurfaces(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const floorY = height * FLOOR_RATIO;
  pill(ctx, -2, -2, width + 4, floorY + 4, 0, CLAY_PALETTE.wall);
  pill(ctx, -2, floorY - 2, width + 4, height - floorY + 4, 0, CLAY_PALETTE.floor);
  softShadow(ctx, width / 2, floorY + 3, width * 0.92, 7, 0.18);
}

function snowY(base: number, speed: number, time: number, height: number, reducedMotion: boolean): number {
  if (reducedMotion) return base * height;
  return (base * height + time * speed) % height;
}

function drawSnow(c: SkinContext, x: number, y: number, width: number, height: number): void {
  for (const flake of SNOWFLAKES) {
    const flakeX = x + flake.x * width;
    const flakeY = y + snowY(flake.y, flake.speed, c.t, height, c.reducedMotion);
    ball(c.ctx, flakeX, flakeY, 1.7, { light: '#ffffff', dark: '#d8e4ff' });
  }
}

function drawWindow(c: SkinContext, width: number): void {
  const x = width - 142;
  const y = 28;
  softShadow(c.ctx, x + WINDOW_WIDTH / 2 + 3, y + WINDOW_HEIGHT / 2 + 5, WINDOW_WIDTH + 8, WINDOW_HEIGHT + 7, 0.22);
  pill(c.ctx, x, y, WINDOW_WIDTH, WINDOW_HEIGHT, 16, CLAY_PALETTE.windowFrame);
  pill(c.ctx, x + 8, y + 8, WINDOW_WIDTH - 16, WINDOW_HEIGHT - 16, 11, CLAY_PALETTE.nightSky);
  drawSnow(c, x + 10, y + 10, WINDOW_WIDTH - 20, WINDOW_HEIGHT - 20);
  pill(c.ctx, x + WINDOW_WIDTH / 2 - 2, y + 8, 4, WINDOW_HEIGHT - 16, 2, CLAY_PALETTE.windowFrame);
  pill(c.ctx, x + 8, y + WINDOW_HEIGHT / 2 - 2, WINDOW_WIDTH - 16, 4, 2, CLAY_PALETTE.windowFrame);
}

function drawTreeBulbs(ctx: CanvasRenderingContext2D, centerX: number, baseY: number): void {
  for (const bulb of BULBS) {
    const x = centerX + bulb.x;
    const y = baseY + bulb.y;
    glow(ctx, x, y, 10, bulb.colors.light);
    ball(ctx, x, y, 4.2, bulb.colors);
  }
}

function drawTree(ctx: CanvasRenderingContext2D, width: number, floorY: number): void {
  const centerX = Math.min(78, width * 0.18);
  const baseY = floorY - 12;
  softShadow(ctx, centerX, floorY + 3, 88, 13);
  pill(ctx, centerX - 7, baseY - 10, 14, 29, 5, CLAY_PALETTE.desk);
  blob(ctx, centerX - 29, baseY - 88, 58, 49, CLAY_PALETTE.tree);
  blob(ctx, centerX - 40, baseY - 66, 80, 58, CLAY_PALETTE.tree);
  blob(ctx, centerX - 49, baseY - 39, 98, 57, CLAY_PALETTE.tree);
  drawTreeBulbs(ctx, centerX, baseY);
  glow(ctx, centerX, baseY - 92, 12, CLAY_PALETTE.gold.light);
  ball(ctx, centerX, baseY - 92, 7, CLAY_PALETTE.gold);
}

export function drawBackground(c: SkinContext, width: number, height: number): void {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;

  c.ctx.save();
  c.ctx.translate(parallax(c.t, c.reducedMotion), 0);
  drawRoomSurfaces(c.ctx, width, height);
  drawWindow(c, width);
  drawTree(c.ctx, width, height * FLOOR_RATIO);
  c.ctx.restore();
}

function drawDeskBody(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  softShadow(ctx, x, y + 67, 166, 14);
  pill(ctx, x - 70, y + 13, 12, 53, 5, CLAY_PALETTE.desk);
  pill(ctx, x + 58, y + 13, 12, 53, 5, CLAY_PALETTE.desk);
  softShadow(ctx, x, y + 17, 154, 15, 0.24);
  pill(ctx, x - 78, y, 156, 18, 8, CLAY_PALETTE.desk);
}

function drawMonitor(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  softShadow(ctx, x + 3, y + 3, 66, 44, 0.26);
  pill(ctx, x - 34, y - 38, 68, 43, 10, { light: '#46495c', dark: '#272832' });
  glow(ctx, x, y - 17, 11, CLAY_PALETTE.monitor.light);
  pill(ctx, x - 28, y - 32, 56, 31, 7, CLAY_PALETTE.monitor);
  pill(ctx, x - 4, y + 3, 8, 12, 3, { light: '#5b5d70', dark: '#30313d' });
  pill(ctx, x - 19, y + 13, 38, 6, 3, { light: '#5b5d70', dark: '#30313d' });
}

export function drawDesk(c: SkinContext, x: number, y: number): void {
  if (![x, y].every(Number.isFinite)) return;

  c.ctx.save();
  c.ctx.translate(-parallax(c.t, c.reducedMotion), 0);
  drawDeskBody(c.ctx, x, y);
  drawMonitor(c.ctx, x + 18, y);
  c.ctx.restore();
}
