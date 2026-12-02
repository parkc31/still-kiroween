import type {
  AgentLook,
  AgentPose,
  PropKind,
  Skin,
  SkinContext,
  Stage,
} from '../../../contracts';

const COLORS = {
  wall: '#6a4a63',
  floor: '#c98f61',
  desk: '#a8683e',
  screen: '#8ff0c4',
  skin: '#ffe1bf',
  clothing: '#d36c76',
  ghost: '#ece4d6',
  shadow: '#282422',
  ink: '#523a52',
  stage: {
    cute: '#fff0a8',
    suspicious: '#e0a92c',
    scary: '#b0101a',
  },
} as const;

const PLACEHOLDER_HORROR = {
  levels: ['#090808', '#282422', '#7c746a', '#ece4d6'],
  accent: '#b0101a',
} as const satisfies Skin['horror'];

export const placeholderSkin: Skin = {
  id: 'placeholder',
  horror: PLACEHOLDER_HORROR,
  drawBackground,
  drawProp,
  drawDesk,
  drawAgent,
  drawSilhouette,
  drawBadge,
  drawMiniGhost,
};

function drawBackground({ ctx }: SkinContext, width: number, height: number): void {
  drawRoundedRect(ctx, 0, 0, width, height, 20, COLORS.wall);
  drawRoundedRect(ctx, 0, height * 0.66, width, height * 0.34, 12, COLORS.floor);
}

function drawProp({ ctx }: SkinContext, kind: PropKind, x: number, y: number, stage: Stage | null, exorcise: number): void {
  const opacity = 1 - clamp(exorcise, 0, 1);
  ctx.fillStyle = stageColor(stage, opacity);

  if (kind === 'clock') {
    drawCircle(ctx, x, y, 12, stageColor(stage, opacity));
    drawLine(ctx, x, y, x + 4, y - 4, COLORS.ink);
    return;
  }

  const [width, height] = kind === 'scroll' ? [28, 12] : [22, 18];
  drawRoundedRect(ctx, x - width / 2, y - height / 2, width, height, 5, stageColor(stage, opacity));
  drawLine(ctx, x - 6, y, x + 6, y, COLORS.ink);
}

function drawDesk({ ctx }: SkinContext, x: number, y: number): void {
  drawRoundedRect(ctx, x - 32, y - 10, 64, 20, 8, COLORS.desk);
  drawRoundedRect(ctx, x - 16, y - 30, 32, 18, 4, COLORS.screen);
  drawLine(ctx, x, y - 12, x, y - 5, COLORS.ink);
}

function drawAgent({ ctx }: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number): void {
  const bob = pose === 'working' ? Math.sin(frame * Math.PI * 2) * 2 : 0;
  const clothing = look.index % 2 === 0 ? COLORS.clothing : COLORS.screen;
  drawCircle(ctx, x, y - 24 + bob, 12, COLORS.skin);
  drawRoundedRect(ctx, x - 11, y - 12 + bob, 22, 22, 9, clothing);
  drawCircle(ctx, x - 4, y - 25 + bob, 1.5, COLORS.ink);
  drawCircle(ctx, x + 4, y - 25 + bob, 1.5, COLORS.ink);

  if (pose === 'celebrate' || pose === 'waiting') {
    drawLine(ctx, x - 10, y - 5 + bob, x - 18, y - 20 + bob, COLORS.ink);
  }
}

function drawSilhouette({ ctx }: SkinContext, x: number, y: number, scale: number): void {
  const safeScale = Math.max(0, scale);
  drawCircle(ctx, x, y - 18 * safeScale, 7 * safeScale, COLORS.shadow);
  drawRoundedRect(ctx, x - 6 * safeScale, y - 13 * safeScale, 12 * safeScale, 24 * safeScale, 6 * safeScale, COLORS.shadow);
  drawCircle(ctx, x - 2 * safeScale, y - 19 * safeScale, safeScale, PLACEHOLDER_HORROR.accent);
  drawCircle(ctx, x + 2 * safeScale, y - 19 * safeScale, safeScale, PLACEHOLDER_HORROR.accent);
}

function drawBadge({ ctx }: SkinContext, text: string, x: number, y: number, glitch: number): void {
  const offset = clamp(glitch, 0, 1) * 2;
  drawRoundedRect(ctx, x - 28 + offset, y - 8, 56, 16, 8, COLORS.ink);
  ctx.fillStyle = COLORS.ghost;
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawMiniGhost({ ctx }: SkinContext, x: number, y: number): void {
  drawCircle(ctx, x, y - 5, 7, COLORS.ghost);
  drawRoundedRect(ctx, x - 7, y - 5, 14, 12, 6, COLORS.ghost);
  drawCircle(ctx, x - 2.5, y - 5, 1, COLORS.ink);
  drawCircle(ctx, x + 2.5, y - 5, 1, COLORS.ink);
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, color: string): void {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawCircle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawLine(ctx: CanvasRenderingContext2D, fromX: number, fromY: number, toX: number, toY: number, color: string): void {
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function stageColor(stage: Stage | null, opacity: number): string {
  const color = stage === null ? COLORS.ghost : COLORS.stage[stage];
  return opacity === 1 ? color : `${color}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
