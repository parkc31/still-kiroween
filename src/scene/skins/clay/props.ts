import type { PropKind, SkinContext, Stage } from '../../../contracts';
import { CLAY_PALETTE, type ClayGradient } from './palette';
import { ball, blob, glow, pill, softShadow } from './shapes';

const DARK_CLAY = { light: '#6a625c', dark: '#302b28' } as const;
const PAPER_INK = { light: '#8d795c', dark: '#544432' } as const;
const CLOCK_FACE = { light: '#fff5dc', dark: '#cdbd9e' } as const;
const STAGE_ORDER = ['cute', 'suspicious', 'scary'] as const;

type PropPalette = Readonly<{
  primary: ClayGradient;
  secondary: ClayGradient;
}>;

const PROP_PALETTES = {
  scroll: [
    { primary: CLAY_PALETTE.parchment, secondary: { light: '#b88a50', dark: '#76502d' } },
    { primary: { light: '#e2d4b8', dark: '#ad9873' }, secondary: { light: '#9d805e', dark: '#68503a' } },
    { primary: { light: '#b7aea0', dark: '#776f65' }, secondary: DARK_CLAY },
  ],
  board: [
    { primary: CLAY_PALETTE.blue, secondary: CLAY_PALETTE.parchment },
    { primary: { light: '#aeb6c4', dark: '#68717e' }, secondary: { light: '#ddd2bc', dark: '#aa9c82' } },
    { primary: { light: '#8a8784', dark: '#514e4c' }, secondary: { light: '#b3aca0', dark: '#756e64' } },
  ],
  clock: [
    { primary: CLAY_PALETTE.red, secondary: CLOCK_FACE },
    { primary: { light: '#c79083', dark: '#895e56' }, secondary: { light: '#ded2b9', dark: '#a99d86' } },
    { primary: { light: '#8e7770', dark: '#574844' }, secondary: { light: '#aaa49a', dark: '#706a62' } },
  ],
} as const satisfies Readonly<Record<PropKind, readonly PropPalette[]>>;

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function stageIndex(stage: Stage | null): number {
  if (stage === null) return 0;
  const index = STAGE_ORDER.indexOf(stage);
  return index < 0 ? 0 : index;
}

function propPalette(kind: PropKind, stage: Stage | null): PropPalette {
  const palettes = PROP_PALETTES[kind];
  return palettes[stageIndex(stage)] ?? palettes[0];
}

function drawWallMountShadow(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  softShadow(ctx, x + 9, y - height / 2 + 9, width + 6, height + 4, 0.34);
}

function drawScroll(ctx: CanvasRenderingContext2D, x: number, y: number, palette: PropPalette): void {
  drawWallMountShadow(ctx, x, y, 48, 28);
  softShadow(ctx, x + 2, y + 3, 46, 7, 0.3);
  pill(ctx, x - 17, y - 27, 34, 25, 7, palette.primary);
  softShadow(ctx, x, y - 23, 28, 4, 0.2);
  pill(ctx, x - 20, y - 30, 40, 7, 3.5, palette.secondary);
  pill(ctx, x - 20, y - 7, 40, 7, 3.5, palette.secondary);
  for (const offsetY of [-19, -14, -9] as const) {
    pill(ctx, x - 10, y + offsetY, 20, 2, 1, PAPER_INK);
  }
}

function drawBoard(ctx: CanvasRenderingContext2D, x: number, y: number, palette: PropPalette): void {
  drawWallMountShadow(ctx, x, y, 49, 35);
  softShadow(ctx, x + 2, y + 3, 47, 7, 0.3);
  pill(ctx, x - 19, y - 33, 38, 33, 6, palette.primary);
  softShadow(ctx, x, y - 14, 29, 5, 0.22);
  pill(ctx, x - 14, y - 28, 28, 23, 5, palette.secondary);
  ball(ctx, x - 13, y - 27, 2.5, CLAY_PALETTE.gold);
  ball(ctx, x + 13, y - 27, 2.5, CLAY_PALETTE.gold);
  ball(ctx, x - 6, y - 18, 4, CLAY_PALETTE.skin);
  pill(ctx, x, y - 21, 9, 2, 1, PAPER_INK);
  pill(ctx, x, y - 16, 8, 2, 1, PAPER_INK);
  pill(ctx, x - 8, y - 10, 16, 2, 1, PAPER_INK);
}

function drawHookHand(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.strokeStyle = '#4d3b31';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 11);
  ctx.lineTo(x - 2, y + 2);
  ctx.bezierCurveTo(x - 2, y + 9, x + 9, y + 8, x + 8, y);
  ctx.stroke();
  ctx.restore();
  ball(ctx, x - 2, y - 11, 2.4, DARK_CLAY);
}

function drawBrokenHookHandle(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  pill(ctx, x + 12, y - 32, 10, 7, 3.5, DARK_CLAY);
  ctx.save();
  ctx.strokeStyle = '#4d3b31';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 19, y - 29);
  ctx.bezierCurveTo(x + 31, y - 31, x + 33, y - 20, x + 30, y - 13);
  ctx.bezierCurveTo(x + 27, y - 6, x + 18, y - 8, x + 20, y - 17);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 3);
  ctx.lineTo(x + 13, y + 1);
  ctx.stroke();
  ctx.restore();
  ball(ctx, x + 18, y - 3, 2.8, DARK_CLAY);
}

function drawClock(ctx: CanvasRenderingContext2D, x: number, y: number, palette: PropPalette): void {
  drawWallMountShadow(ctx, x, y, 56, 43);
  softShadow(ctx, x + 2, y + 4, 52, 10, 0.35);
  pill(ctx, x - 14, y - 8, 8, 9, 4, palette.primary);
  pill(ctx, x + 6, y - 8, 8, 9, 4, palette.primary);
  ball(ctx, x, y - 18, 18, palette.primary);
  ball(ctx, x, y - 18, 13, palette.secondary);
  softShadow(ctx, x, y - 34, 18, 4, 0.2);
  blob(ctx, x - 17, y - 39, 15, 10, palette.primary);
  blob(ctx, x + 2, y - 39, 15, 10, palette.primary);
  pill(ctx, x - 2, y - 40, 4, 6, 2, DARK_CLAY);
  drawBrokenHookHandle(ctx, x, y);
  drawHookHand(ctx, x, y - 18);
}

function drawPropShape(ctx: CanvasRenderingContext2D, kind: PropKind, x: number, y: number, palette: PropPalette): void {
  if (kind === 'scroll') {
    drawScroll(ctx, x, y, palette);
  } else if (kind === 'board') {
    drawBoard(ctx, x, y, palette);
  } else {
    drawClock(ctx, x, y, palette);
  }
}

function drawRestoration(ctx: CanvasRenderingContext2D, kind: PropKind, x: number, y: number, progress: number): void {
  if (progress <= 0) return;
  ctx.save();
  ctx.globalAlpha = progress;
  drawPropShape(ctx, kind, x, y, propPalette(kind, 'cute'));
  ctx.restore();

  const sparkle = Math.sin(progress * Math.PI);
  if (sparkle <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = sparkle;
  glow(ctx, x + 12, y - 31, 9, 'rgba(255, 240, 168, 0.65)');
  ball(ctx, x + 12, y - 31, 2.2, CLAY_PALETTE.gold);
  ball(ctx, x - 14, y - 18, 1.6, CLAY_PALETTE.gold);
  ctx.restore();
}

export function drawProp(c: SkinContext, kind: PropKind, x: number, y: number, stage: Stage | null, exorcise: number): void {
  if (![x, y].every(Number.isFinite)) return;
  const progress = clampProgress(exorcise);
  drawPropShape(c.ctx, kind, x, y, propPalette(kind, stage));
  drawRestoration(c.ctx, kind, x, y, progress);
}
