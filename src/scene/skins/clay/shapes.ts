import { LIGHTING, type ClayGradient } from './palette';

export type ClayPath = (ctx: CanvasRenderingContext2D) => void;

const MIN_GRADIENT_RADIUS = 0.1;
const RIM_OFFSET = 0.65;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function hasArea(width: number, height: number): boolean {
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
}

function clayGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  colors: ClayGradient,
): CanvasGradient {
  const radius = Math.max(width, height) / 2;
  const gradient = ctx.createRadialGradient(
    x + width * (0.5 + LIGHTING.keyLightX),
    y + height * (0.5 + LIGHTING.keyLightY),
    Math.max(MIN_GRADIENT_RADIUS, radius * 0.08),
    x + width / 2,
    y + height / 2,
    Math.max(MIN_GRADIENT_RADIUS, radius),
  );
  gradient.addColorStop(0, colors.light);
  gradient.addColorStop(1, colors.dark);
  return gradient;
}

function fillClayPath(
  ctx: CanvasRenderingContext2D,
  path: ClayPath,
  bounds: Readonly<{ x: number; y: number; width: number; height: number }>,
  colors: ClayGradient,
): void {
  ctx.save();
  ctx.fillStyle = clayGradient(ctx, bounds.x, bounds.y, bounds.width, bounds.height, colors);
  path(ctx);
  ctx.fill();
  ctx.restore();
  rimLight(ctx, path, 0.28);
}

export function softShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  alpha: number = LIGHTING.shadowAlpha,
): void {
  if (!hasArea(width, height)) return;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.filter = `blur(${Math.max(1, Math.min(width, height) * 0.35)}px)`;
  ctx.fillStyle = LIGHTING.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y, width / 2, height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function rimLight(
  ctx: CanvasRenderingContext2D,
  path: ClayPath,
  strength = 0.3,
): void {
  ctx.save();
  ctx.translate(RIM_OFFSET, RIM_OFFSET);
  ctx.globalAlpha = clamp(strength, 0, 1);
  ctx.strokeStyle = LIGHTING.rim;
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path(ctx);
  ctx.stroke();
  ctx.restore();
}

export function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  const safeRadius = clamp(radius, 0, LIGHTING.maxGlowRadius);
  if (safeRadius === 0) return;

  const gradient = ctx.createRadialGradient(x, y, 0, x, y, safeRadius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, safeRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function highlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha = 0.55,
): void {
  if (!Number.isFinite(radius) || radius <= 0) return;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = LIGHTING.highlight;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function ball(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colors: ClayGradient,
): void {
  if (!Number.isFinite(radius) || radius <= 0) return;

  const path: ClayPath = (target) => {
    target.beginPath();
    target.arc(x, y, radius, 0, Math.PI * 2);
    target.closePath();
  };
  fillClayPath(ctx, path, { x: x - radius, y: y - radius, width: radius * 2, height: radius * 2 }, colors);
  highlight(ctx, x + radius * LIGHTING.keyLightX, y + radius * LIGHTING.keyLightY, radius * 0.12);
}

export function pill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  colors: ClayGradient,
): void {
  if (!hasArea(width, height)) return;

  const safeRadius = clamp(radius, 0, Math.min(width, height) / 2);
  const path: ClayPath = (target) => {
    target.beginPath();
    target.roundRect(x, y, width, height, safeRadius);
    target.closePath();
  };
  fillClayPath(ctx, path, { x, y, width, height }, colors);
  highlight(ctx, x + width * 0.24, y + height * 0.22, Math.min(width, height) * 0.06);
}

export function blob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  colors: ClayGradient,
): void {
  if (!hasArea(width, height)) return;

  const path: ClayPath = (target) => {
    target.beginPath();
    target.moveTo(x + width * 0.5, y);
    target.bezierCurveTo(x + width * 0.86, y, x + width, y + height * 0.24, x + width, y + height * 0.52);
    target.bezierCurveTo(x + width, y + height * 0.86, x + width * 0.72, y + height, x + width * 0.48, y + height);
    target.bezierCurveTo(x + width * 0.14, y + height, x, y + height * 0.78, x, y + height * 0.46);
    target.bezierCurveTo(x, y + height * 0.16, x + width * 0.2, y, x + width * 0.5, y);
    target.closePath();
  };
  fillClayPath(ctx, path, { x, y, width, height }, colors);
  highlight(ctx, x + width * 0.24, y + height * 0.2, Math.min(width, height) * 0.06);
}
