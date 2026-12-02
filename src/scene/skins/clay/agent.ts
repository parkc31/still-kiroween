import type { AgentLook, AgentPose, SkinContext } from '../../../contracts';
import { CLAY_PALETTE, type ClayGradient } from './palette';
import { ball, blob, pill, softShadow } from './shapes';

const TAU = Math.PI * 2;
const HEAD_RADIUS = 13;
const BODY_COLORS = [
  CLAY_PALETTE.red,
  CLAY_PALETTE.blue,
  CLAY_PALETTE.tree,
  { light: '#c6a7e8', dark: '#76528f' },
] as const satisfies readonly ClayGradient[];
const SCARF_COLORS = {
  sol: { light: '#ffb45e', dark: '#c86b2e' },
  terra: { light: '#a8b76d', dark: '#65763b' },
  luna: { light: '#bfe2ff', dark: '#6f9fc9' },
  other: [
    { light: '#ff9a8f', dark: '#c95550' },
    { light: '#c6a7e8', dark: '#76528f' },
    { light: '#9ce2c2', dark: '#4f9977' },
    { light: '#ffc071', dark: '#c57432' },
  ],
} as const;
const HAIR = { light: '#76503d', dark: '#35251f' } as const;
const DARK = { light: '#59443b', dark: '#211713' } as const;
const WHITE = { light: '#ffffff', dark: '#ddd8d4' } as const;
const SILVER = { light: '#f4f5ff', dark: '#9ca6bd' } as const;
const CORAL = { light: '#ff9a8f', dark: '#c95550' } as const;

type ModelFamily = 'sol' | 'terra' | 'luna' | 'other' | 'none';
type HatKind = 'santa' | 'elf' | 'earmuffs' | 'beanie';
type AgentRole = 'scanner' | 'scene' | 'panel' | 'extension' | 'unknown';
type LimbRect = readonly [number, number, number, number];

interface PoseLayout {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly upperOffsetX: number;
  readonly upperOffsetY: number;
  readonly upperRotation: number;
  readonly leftArm: LimbRect;
  readonly rightArm: LimbRect;
  readonly leftLeg: LimbRect;
  readonly rightLeg: LimbRect;
  readonly shadowWidth: number;
}

export interface ModelStyle {
  readonly family: ModelFamily;
  readonly scarf: ClayGradient | null;
}

function clampFrame(frame: number, reducedMotion: boolean): number {
  if (reducedMotion || !Number.isFinite(frame)) return 0;
  return Math.min(1, Math.max(0, frame));
}

function positiveIndex(index: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.abs(Math.trunc(index));
}

function hashWord(word: string): number {
  return [...word].reduce((hash, character) => ((hash * 31) + character.charCodeAt(0)) >>> 0, 0);
}

export function modelStyle(model: string | null): ModelStyle {
  if (model === null || model.trim() === '') return { family: 'none', scarf: null };
  const normalized = model.toLowerCase();
  if (normalized.includes('sol')) return { family: 'sol', scarf: SCARF_COLORS.sol };
  if (normalized.includes('terra')) return { family: 'terra', scarf: SCARF_COLORS.terra };
  if (normalized.includes('luna')) return { family: 'luna', scarf: SCARF_COLORS.luna };
  const firstWord = normalized.trim().split(/\s+/u)[0] ?? normalized;
  const scarfIndex = hashWord(firstWord) % SCARF_COLORS.other.length;
  return { family: 'other', scarf: SCARF_COLORS.other[scarfIndex] ?? SCARF_COLORS.other[0] };
}

function hatKind(index: number): HatKind {
  return (['santa', 'elf', 'earmuffs', 'beanie'] as const)[positiveIndex(index) % 4] ?? 'santa';
}

function poseLayout(pose: AgentPose, frame: number): PoseLayout {
  const wave = Math.sin(frame * TAU);
  if (pose === 'working') {
    return {
      offsetX: 0,
      offsetY: -Math.abs(wave) * 2,
      upperOffsetX: 7,
      upperOffsetY: 1,
      upperRotation: 0.14,
      leftArm: [-24, -34, 19, 7],
      rightArm: [4, -23, 19, 7],
      leftLeg: [-27, -15, 11, 12],
      rightLeg: [16, -12, 11, 12],
      shadowWidth: 43 - Math.abs(wave) * 5,
    };
  }
  if (pose === 'celebrate') {
    return { offsetX: 0, offsetY: -Math.abs(wave) * 1.5, upperOffsetX: 0, upperOffsetY: 0, upperRotation: 0, leftArm: [-21, -49, 7, 23], rightArm: [14, -49, 7, 23], leftLeg: [-12, -15, 9, 12], rightLeg: [3, -15, 9, 12], shadowWidth: 34 };
  }
  if (pose === 'blocked') {
    return { offsetX: 0, offsetY: 2 + Math.abs(wave) * 0.5, upperOffsetX: -2, upperOffsetY: 8, upperRotation: -0.07, leftArm: [-22, -25, 9, 14], rightArm: [13, -26, 9, 14], leftLeg: [-19, -11, 17, 8], rightLeg: [2, -11, 17, 8], shadowWidth: 45 };
  }
  if (pose === 'waiting') {
    return { offsetX: -2, offsetY: 0, upperOffsetX: 0, upperOffsetY: 0, upperRotation: 0, leftArm: [-20, -29, 7, 19], rightArm: [15 + wave, -68, 8, 40], leftLeg: [-12, -15, 9, 12], rightLeg: [3, -15, 9, 12], shadowWidth: 43 };
  }
  return { offsetX: 0, offsetY: wave * 0.7, upperOffsetX: 0, upperOffsetY: 0, upperRotation: 0, leftArm: [-20, -29, 7, 18], rightArm: [13, -29, 7, 18], leftLeg: [-17, -13, 15, 9], rightLeg: [2, -13, 15, 9], shadowWidth: 46 };
}

function drawLimb(ctx: CanvasRenderingContext2D, x: number, y: number, rect: LimbRect, colors: ClayGradient): void {
  const [offsetX, offsetY, width, height] = rect;
  pill(ctx, x + offsetX, y + offsetY, width, height, Math.min(4, width / 2), colors);
}

function drawLegs(ctx: CanvasRenderingContext2D, x: number, y: number, layout: PoseLayout): void {
  drawLimb(ctx, x, y, layout.leftLeg, DARK);
  drawLimb(ctx, x, y, layout.rightLeg, DARK);
}

function drawArms(ctx: CanvasRenderingContext2D, x: number, y: number, layout: PoseLayout, colors: ClayGradient): void {
  drawLimb(ctx, x, y, layout.leftArm, colors);
  drawLimb(ctx, x, y, layout.rightArm, colors);
}

function drawTorso(ctx: CanvasRenderingContext2D, x: number, y: number, pose: AgentPose, colors: ClayGradient): void {
  if (pose === 'blocked') {
    blob(ctx, x - 17, y - 33, 34, 22, colors);
    return;
  }
  if (pose === 'working') {
    blob(ctx, x - 14, y - 39, 28, 30, colors);
    return;
  }
  blob(ctx, x - 15, y - 36, 30, 27, colors);
}

function withUpperLean(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, draw: () => void): void {
  const pivotY = angle > 0 ? y - 10 : y - 24;
  ctx.save();
  ctx.translate(x, pivotY);
  ctx.rotate(angle);
  ctx.translate(-x, -pivotY);
  draw();
  ctx.restore();
}

function drawFace(ctx: CanvasRenderingContext2D, x: number, y: number, blocked: boolean): void {
  const eyeY = y - 48 + (blocked ? 2 : 0);
  ball(ctx, x - 5, eyeY, 1.7, DARK);
  ball(ctx, x + 5, eyeY, 1.7, DARK);
  ball(ctx, x - 9, eyeY + 5, 2.2, { light: '#ffaaa4', dark: '#e77d78' });
  ball(ctx, x + 9, eyeY + 5, 2.2, { light: '#ffaaa4', dark: '#e77d78' });
  pill(ctx, x - 3, eyeY + (blocked ? 8 : 7), 6, 2, 1, blocked ? DARK : CLAY_PALETTE.red);
}

function drawScarf(ctx: CanvasRenderingContext2D, x: number, y: number, colors: ClayGradient | null): void {
  if (colors === null) return;
  pill(ctx, x - 13, y - 38, 26, 7, 3.5, colors);
  pill(ctx, x + 6, y - 34, 7, 13, 3, colors);
}

function familyHat(family: ModelFamily, fallback: HatKind): HatKind {
  if (family === 'sol') return 'santa';
  if (family === 'terra') return 'elf';
  if (family === 'luna') return 'earmuffs';
  if (family === 'other') return 'beanie';
  return fallback;
}

function drawHat(ctx: CanvasRenderingContext2D, x: number, y: number, fallback: HatKind, family: ModelFamily): void {
  const kind = familyHat(family, fallback);
  if (kind === 'elf') {
    blob(ctx, x - 17, y - 75, 34, 20, CLAY_PALETTE.tree);
    pill(ctx, x - 18, y - 60, 36, 6, 3, CLAY_PALETTE.gold);
    ball(ctx, x + 15, y - 72, 3.5, CLAY_PALETTE.gold);
    return;
  }
  if (kind === 'earmuffs') {
    const colors = family === 'luna' ? SILVER : CLAY_PALETTE.blue;
    pill(ctx, x - 15, y - 69, 30, 8, 4, colors);
    ball(ctx, x - 16, y - 60, 5, colors);
    ball(ctx, x + 16, y - 60, 5, colors);
    return;
  }
  if (kind === 'beanie') {
    const colors = family === 'other' ? CORAL : CLAY_PALETTE.blue;
    blob(ctx, x - 17, y - 73, 34, 18, colors);
    pill(ctx, x - 18, y - 60, 36, 7, 3.5, colors);
    ball(ctx, x, y - 74, 4, family === 'other' ? CLAY_PALETTE.gold : WHITE);
    return;
  }
  blob(ctx, x - 17, y - 75, 34, 21, CLAY_PALETTE.red);
  pill(ctx, x - 18, y - 60, 36, 7, 3.5, WHITE);
  ball(ctx, x + 14, y - 73, 4, WHITE);
}

function drawOtherStar(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ball(ctx, x, y, 2.8, CLAY_PALETTE.gold);
  ball(ctx, x - 3.3, y, 1.8, CLAY_PALETTE.gold);
  ball(ctx, x + 3.3, y, 1.8, CLAY_PALETTE.gold);
  ball(ctx, x, y - 3.3, 1.8, CLAY_PALETTE.gold);
  ball(ctx, x, y + 3.3, 1.8, CLAY_PALETTE.gold);
}

function drawModelOrnament(ctx: CanvasRenderingContext2D, x: number, y: number, family: ModelFamily): void {
  const ornamentX = x - 8;
  const ornamentY = y - 68;
  if (family === 'sol') {
    ball(ctx, ornamentX, ornamentY, 4.5, CLAY_PALETTE.gold);
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]] as const) ball(ctx, ornamentX + dx, ornamentY + dy, 1.5, CLAY_PALETTE.gold);
  } else if (family === 'terra') {
    blob(ctx, ornamentX - 4, ornamentY - 5, 8, 10, CLAY_PALETTE.tree);
  } else if (family === 'luna') {
    ball(ctx, ornamentX, ornamentY, 4.5, SILVER);
    ball(ctx, ornamentX + 2.5, ornamentY - 1.5, 3.3, CLAY_PALETTE.blue);
  } else if (family === 'other') {
    drawOtherStar(ctx, ornamentX, ornamentY);
  }
}

function agentRole(look: AgentLook): AgentRole {
  const identity = `${look.agentId} ${look.displayName}`.toLowerCase();
  if (identity.includes('scanner')) return 'scanner';
  if (identity.includes('scene')) return 'scene';
  if (identity.includes('panel')) return 'panel';
  if (identity.includes('extension')) return 'extension';
  return 'unknown';
}

function drawScannerLens(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ball(ctx, x - 19, y - 31, 6.5, SILVER);
  ball(ctx, x - 19, y - 31, 4, CLAY_PALETTE.blue);
  pill(ctx, x - 16, y - 27, 4, 12, 2, DARK);
}

function drawSceneBrush(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  pill(ctx, x - 22, y - 31, 5, 15, 2.5, CLAY_PALETTE.gold);
  blob(ctx, x - 25, y - 38, 10, 10, CLAY_PALETTE.red);
}

function drawPanelCard(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  pill(ctx, x - 25, y - 38, 16, 19, 4, DARK);
  pill(ctx, x - 22, y - 35, 10, 13, 2, CLAY_PALETTE.parchment);
  for (const offsetY of [-32, -28, -24] as const) {
    ball(ctx, x - 20, y + offsetY, 1.2, CLAY_PALETTE.tree);
    pill(ctx, x - 17, y + offsetY - 1, 4, 2, 1, CLAY_PALETTE.monitor);
  }
}

function drawExtensionPlug(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  pill(ctx, x - 25, y - 36, 14, 14, 4, CORAL);
  pill(ctx, x - 22, y - 41, 3, 7, 1.5, DARK);
  pill(ctx, x - 16, y - 41, 3, 7, 1.5, DARK);
  pill(ctx, x - 20, y - 24, 5, 8, 2.5, DARK);
}

function drawRoleAccessory(ctx: CanvasRenderingContext2D, look: AgentLook, x: number, y: number): void {
  const role = agentRole(look);
  if (role === 'scanner') drawScannerLens(ctx, x, y);
  else if (role === 'scene') drawSceneBrush(ctx, x, y);
  else if (role === 'panel') drawPanelCard(ctx, x, y);
  else if (role === 'extension') drawExtensionPlug(ctx, x, y);
}

function drawCelebrateSparkles(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  const pulse = 1.6 + Math.abs(Math.sin(frame * TAU)) * 0.9;
  ball(ctx, x - 26, y - 62, pulse, CLAY_PALETTE.gold);
  ball(ctx, x + 26, y - 62, pulse, CLAY_PALETTE.gold);
}

function drawUpperAgent(
  ctx: CanvasRenderingContext2D,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
  layout: PoseLayout,
  bodyColors: ClayGradient,
  style: ModelStyle,
): void {
  withUpperLean(ctx, x, y, layout.upperRotation, () => {
    drawArms(ctx, x, y, layout, bodyColors);
    drawTorso(ctx, x, y, pose, bodyColors);
    ball(ctx, x, y - 49, HEAD_RADIUS, CLAY_PALETTE.skin);
    blob(ctx, x - 13, y - 62, 26, 12, HAIR);
    drawFace(ctx, x, y, pose === 'blocked');
    drawScarf(ctx, x, y, style.scarf);
    drawRoleAccessory(ctx, look, x, y);
    drawHat(ctx, x, y, hatKind(look.index), style.family);
    drawModelOrnament(ctx, x, y, style.family);
    if (pose === 'celebrate') drawCelebrateSparkles(ctx, x, y, frame);
  });
}

export function drawAgent(c: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number): void {
  if (![x, y].every(Number.isFinite)) return;
  const safeFrame = clampFrame(frame, c.reducedMotion);
  const layout = poseLayout(pose, safeFrame);
  const baseX = x + layout.offsetX;
  const baseY = y + layout.offsetY;
  const upperX = baseX + layout.upperOffsetX;
  const upperY = baseY + layout.upperOffsetY;
  const bodyColors = BODY_COLORS[positiveIndex(look.index) % BODY_COLORS.length] ?? CLAY_PALETTE.red;
  const style = modelStyle(look.model);

  softShadow(c.ctx, x, y - 2.5, layout.shadowWidth, 5, pose === 'celebrate' ? 0.24 : 0.3);
  drawLegs(c.ctx, baseX, baseY, layout);
  drawUpperAgent(c.ctx, look, upperX, upperY, pose, safeFrame, layout, bodyColors, style);
}
