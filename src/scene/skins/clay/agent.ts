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

type ModelFamily = 'sol' | 'terra' | 'luna' | 'other' | 'none';
type HatKind = 'santa' | 'elf' | 'earmuffs' | 'beanie';

interface PoseLayout {
  readonly offsetY: number;
  readonly leftArm: readonly [number, number, number, number];
  readonly rightArm: readonly [number, number, number, number];
  readonly seatedLegs: boolean;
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
    return { offsetY: -Math.abs(wave) * 2, leftArm: [-22, -28, 18, 7], rightArm: [4, -28, 18, 7], seatedLegs: false, shadowWidth: 40 - Math.abs(wave) * 5 };
  }
  if (pose === 'celebrate') {
    return { offsetY: -Math.abs(wave) * 1.5, leftArm: [-21, -49, 7, 23], rightArm: [14, -49, 7, 23], seatedLegs: false, shadowWidth: 34 };
  }
  if (pose === 'blocked') {
    return { offsetY: 2 + Math.abs(wave) * 0.5, leftArm: [-20, -29, 7, 19], rightArm: [13, -29, 7, 19], seatedLegs: false, shadowWidth: 45 };
  }
  if (pose === 'waiting') {
    return { offsetY: 0, leftArm: [-20, -29, 7, 19], rightArm: [14 + wave, -51, 7, 24], seatedLegs: false, shadowWidth: 43 };
  }
  return { offsetY: wave * 0.7, leftArm: [-20, -29, 7, 18], rightArm: [13, -29, 7, 18], seatedLegs: true, shadowWidth: 46 };
}

function drawLimbs(ctx: CanvasRenderingContext2D, x: number, y: number, layout: PoseLayout, colors: ClayGradient): void {
  const [leftX, leftY, leftWidth, leftHeight] = layout.leftArm;
  const [rightX, rightY, rightWidth, rightHeight] = layout.rightArm;
  pill(ctx, x + leftX, y + leftY, leftWidth, leftHeight, 4, colors);
  pill(ctx, x + rightX, y + rightY, rightWidth, rightHeight, 4, colors);
  if (layout.seatedLegs) {
    pill(ctx, x - 17, y - 13, 15, 9, 4, DARK);
    pill(ctx, x + 2, y - 13, 15, 9, 4, DARK);
    return;
  }
  pill(ctx, x - 12, y - 15, 9, 12, 4, DARK);
  pill(ctx, x + 3, y - 15, 9, 12, 4, DARK);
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

function drawHat(ctx: CanvasRenderingContext2D, x: number, y: number, kind: HatKind): void {
  if (kind === 'elf') {
    blob(ctx, x - 17, y - 75, 34, 20, CLAY_PALETTE.tree);
    pill(ctx, x - 18, y - 60, 36, 6, 3, CLAY_PALETTE.gold);
    ball(ctx, x + 15, y - 72, 3.5, CLAY_PALETTE.gold);
    return;
  }
  if (kind === 'earmuffs') {
    pill(ctx, x - 15, y - 69, 30, 8, 4, CLAY_PALETTE.blue);
    ball(ctx, x - 16, y - 60, 5, CLAY_PALETTE.blue);
    ball(ctx, x + 16, y - 60, 5, CLAY_PALETTE.blue);
    return;
  }
  if (kind === 'beanie') {
    blob(ctx, x - 17, y - 73, 34, 18, CLAY_PALETTE.blue);
    pill(ctx, x - 18, y - 60, 36, 7, 3.5, CLAY_PALETTE.blue);
    ball(ctx, x, y - 74, 4, WHITE);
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

function drawCelebrateSparkles(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  const pulse = 1.6 + Math.abs(Math.sin(frame * TAU)) * 0.9;
  ball(ctx, x - 26, y - 62, pulse, CLAY_PALETTE.gold);
  ball(ctx, x + 26, y - 62, pulse, CLAY_PALETTE.gold);
}

export function drawAgent(c: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number): void {
  if (![x, y].every(Number.isFinite)) return;
  const safeFrame = clampFrame(frame, c.reducedMotion);
  const layout = poseLayout(pose, safeFrame);
  const baseY = y + layout.offsetY;
  const bodyColors = BODY_COLORS[positiveIndex(look.index) % BODY_COLORS.length] ?? CLAY_PALETTE.red;
  const style = modelStyle(look.model);

  softShadow(c.ctx, x, y - 2.5, layout.shadowWidth, 5, pose === 'celebrate' ? 0.24 : 0.3);
  drawLimbs(c.ctx, x, baseY, layout, bodyColors);
  blob(c.ctx, x - 15, baseY - 36, 30, 27, bodyColors);
  ball(c.ctx, x, baseY - 49, HEAD_RADIUS, CLAY_PALETTE.skin);
  blob(c.ctx, x - 13, baseY - 62, 26, 12, HAIR);
  drawFace(c.ctx, x, baseY, pose === 'blocked');
  drawScarf(c.ctx, x, baseY, style.scarf);
  drawHat(c.ctx, x, baseY, hatKind(look.index));
  drawModelOrnament(c.ctx, x, baseY, style.family);
  if (pose === 'celebrate') drawCelebrateSparkles(c.ctx, x, baseY, safeFrame);
}
