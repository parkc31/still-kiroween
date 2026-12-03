import type { SkinContext } from '../../../contracts';
import { CLAY_PALETTE } from './palette';
import { pill, softShadow } from './shapes';

const BADGE_HEIGHT = 14;
const HORIZONTAL_PADDING = 7;
const MAX_LABEL_LENGTH = 24;
const MIN_BADGE_WIDTH = 32;
const BADGE_FONT = '600 8px system-ui, sans-serif';
const GLITCH_GLYPHS = ['▒', '░', '▓'] as const;

function clampGlitch(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function badgeLabel(text: string): string {
  const normalized = text.trim().replace(/\s+/gu, ' ');
  if (normalized === '') return 'Unknown';
  if (normalized.length <= MAX_LABEL_LENGTH) return normalized;
  return `${normalized.slice(0, MAX_LABEL_LENGTH - 1)}…`;
}

function hashText(text: string): number {
  return [...text].reduce((hash, character) => ((hash * 33) ^ character.charCodeAt(0)) >>> 0, 5381);
}

export function glitchLabel(text: string, glitch: number): string {
  const label = badgeLabel(text);
  const amount = clampGlitch(glitch);
  if (amount === 0) return label;

  const interval = Math.max(2, Math.round(7 - amount * 5));
  const hash = hashText(label);
  const offset = hash % interval;
  return [...label].map((character, index) => {
    if (/\s/u.test(character) || index % interval !== offset) return character;
    return GLITCH_GLYPHS[(hash + index) % GLITCH_GLYPHS.length] ?? GLITCH_GLYPHS[0];
  }).join('');
}

function drawGlitchEchoes(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, glitch: number): void {
  if (glitch <= 0) return;
  const offset = 0.5 + glitch * 1.5;
  ctx.save();
  ctx.globalAlpha = 0.35 * glitch;
  ctx.fillStyle = '#ff4d55';
  ctx.fillText(label, x - offset, y);
  ctx.fillStyle = '#55e6df';
  ctx.fillText(label, x + offset, y);
  ctx.restore();
}

function badgeWidth(ctx: CanvasRenderingContext2D, label: string): number {
  return Math.max(MIN_BADGE_WIDTH, ctx.measureText(label).width + HORIZONTAL_PADDING * 2);
}

/** The width `drawBadge` uses for this text. Glitch glyphs never change it. */
export function measureBadge(c: SkinContext, text: string): number {
  c.ctx.save();
  c.ctx.font = BADGE_FONT;
  const width = badgeWidth(c.ctx, badgeLabel(text));
  c.ctx.restore();
  return width;
}

export function drawBadge(c: SkinContext, text: string, x: number, y: number, glitch: number): void {
  if (![x, y].every(Number.isFinite)) return;
  const amount = clampGlitch(glitch);
  const label = glitchLabel(text, amount);
  c.ctx.save();
  c.ctx.font = BADGE_FONT;
  c.ctx.textAlign = 'center';
  c.ctx.textBaseline = 'middle';
  const width = badgeWidth(c.ctx, badgeLabel(text));
  softShadow(c.ctx, x, y + BADGE_HEIGHT + 1, width * 0.82, 4, 0.24);
  pill(c.ctx, x - width / 2, y, width, BADGE_HEIGHT, BADGE_HEIGHT / 2, CLAY_PALETTE.badge);
  drawGlitchEchoes(c.ctx, label, x, y + BADGE_HEIGHT / 2, amount);
  c.ctx.fillStyle = CLAY_PALETTE.badge.text;
  c.ctx.fillText(label, x, y + BADGE_HEIGHT / 2);
  c.ctx.restore();
}
