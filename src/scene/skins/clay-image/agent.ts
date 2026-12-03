import type { AgentLook, AgentPose, SkinContext } from '../../../contracts';
import {
  POSSESSED_EYE_COLOR,
  POSSESSED_EYE_CORE_COLOR,
  possessedEyeBrightness,
  type PossessedEyeAppearance,
} from '../../possessedEyes';
import { softShadow } from '../clay/shapes';
import { elfAsset, elfEyePoints, elfId } from './elves';
import type { ImageLibrary } from './library';

const TAU = Math.PI * 2;
/** Source images are 256x384 at 4x the logical scene resolution. */
const SOURCE_WIDTH = 256;
const SOURCE_HEIGHT = 384;
const LOGICAL_SCALE = 0.25;
/** Feet rest 16 source pixels above the bottom edge. */
const BASELINE_PAD = 16;
const EYE_RADIUS = 2.35;
const EYE_CORE_RADIUS = 0.7;

function hop(pose: AgentPose, frame: number): number {
  const wave = Math.sin(frame * TAU);
  if (pose === 'celebrate') return -Math.abs(wave) * 3;
  if (pose === 'working') return -Math.abs(wave) * 2;
  return wave * 0.7;
}

function shadowWidth(pose: AgentPose): number {
  return pose === 'celebrate' ? 34 : 48;
}

function placement(c: SkinContext, x: number, y: number, pose: AgentPose, frame: number) {
  const lift = c.reducedMotion ? 0 : hop(pose, frame);
  const width = SOURCE_WIDTH * LOGICAL_SCALE;
  const height = SOURCE_HEIGHT * LOGICAL_SCALE;
  return { lift, width, height, left: x - width / 2, top: y + BASELINE_PAD * LOGICAL_SCALE - height + lift };
}

function drawElfLayer(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
  haunted: boolean,
): boolean {
  if (![x, y, frame].every(Number.isFinite)) return false;
  const image = library.get(elfAsset(elfId(look), pose));
  if (image === null) return false;
  const box = placement(c, x, y, pose, frame);
  if (!haunted) softShadow(c.ctx, x, y - 1.5, shadowWidth(pose) + box.lift * 2, 5, pose === 'celebrate' ? 0.24 : 0.3);
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(image, box.left, box.top, box.width, box.height);
  return true;
}

/** Draws the healthy elf, or false so the caller can use the code fallback. */
export function drawElf(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
): boolean {
  return drawElfLayer(c, library, look, x, y, pose, frame, false);
}

/** Draws the same pose image clipped by the global haunted-cell corruption. */
export function drawHauntedElf(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
): boolean {
  return drawElfLayer(c, library, look, x, y, pose, frame, true);
}

/** Draws two static accent points after the dither pass so possession stays legible. */
export function drawPossessedElfEyes(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
  appearance: PossessedEyeAppearance,
): boolean {
  if (library.get(elfAsset(elfId(look), pose)) === null) return false;
  const box = placement(c, x, y, pose, frame);
  const alpha = possessedEyeBrightness(appearance, c.t, c.reducedMotion);
  if (alpha <= 0) return false;

  const points = elfEyePoints(look, pose).map((point) => ({
    x: box.left + point.x * LOGICAL_SCALE,
    y: box.top + point.y * LOGICAL_SCALE,
  }));
  c.ctx.save();
  c.ctx.globalAlpha *= alpha;
  c.ctx.fillStyle = POSSESSED_EYE_COLOR;
  c.ctx.shadowColor = POSSESSED_EYE_CORE_COLOR;
  c.ctx.shadowBlur = appearance.glowRadius;
  c.ctx.beginPath();
  for (const point of points) c.ctx.arc(point.x, point.y, EYE_RADIUS, 0, TAU);
  c.ctx.fill();
  c.ctx.shadowBlur = 0;
  c.ctx.fillStyle = POSSESSED_EYE_CORE_COLOR;
  c.ctx.beginPath();
  for (const point of points) c.ctx.arc(point.x, point.y, EYE_CORE_RADIUS, 0, TAU);
  c.ctx.fill();
  c.ctx.restore();
  return true;
}
