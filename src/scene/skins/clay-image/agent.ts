import type { AgentLook, AgentPose, SkinContext } from '../../../contracts';
import { softShadow } from '../clay/shapes';
import type { ImageLibrary } from './library';
import { GPT_LOOP, charmAsset, gptVariant, mascotAsset, mascotFamily } from './mascots';

const TAU = Math.PI * 2;
/** Source images are 256x384 at 4x the logical scene resolution. */
const SOURCE_WIDTH = 256;
const SOURCE_HEIGHT = 384;
const LOGICAL_SCALE = 0.25;
/** Feet rest 16 source pixels above the bottom edge. */
const BASELINE_PAD = 16;
const CHARM_SIZE = 15;

function hop(pose: AgentPose, frame: number): number {
  const wave = Math.sin(frame * TAU);
  if (pose === 'celebrate') return -Math.abs(wave) * 3;
  if (pose === 'working') return -Math.abs(wave) * 2;
  return wave * 0.7;
}

function shadowWidth(pose: AgentPose): number {
  return pose === 'celebrate' ? 34 : 48;
}

function drawCharm(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  pose: AgentPose,
  left: number,
  top: number,
): void {
  const charm = library.get(charmAsset(gptVariant(look.model)));
  if (charm === null) return;
  const loop = GPT_LOOP[pose];
  const x = left + loop.x * LOGICAL_SCALE;
  const y = top + loop.y * LOGICAL_SCALE;
  c.ctx.drawImage(charm, x - CHARM_SIZE / 2, y - 1.5, CHARM_SIZE, CHARM_SIZE);
}

/** Draws the mascot, or returns false so the caller can use the code-drawn fallback. */
export function drawMascot(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
): boolean {
  if (![x, y, frame].every(Number.isFinite)) return false;
  const family = mascotFamily(look);
  const image = library.get(mascotAsset(family, pose));
  if (image === null) return false;

  const lift = c.reducedMotion ? 0 : hop(pose, frame);
  const width = SOURCE_WIDTH * LOGICAL_SCALE;
  const height = SOURCE_HEIGHT * LOGICAL_SCALE;
  const left = x - width / 2;
  const top = y + BASELINE_PAD * LOGICAL_SCALE - height + lift;

  softShadow(c.ctx, x, y - 1.5, shadowWidth(pose) + lift * 2, 5, pose === 'celebrate' ? 0.24 : 0.3);
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(image, left, top, width, height);
  if (family === 'gpt') drawCharm(c, library, look, pose, left, top);
  return true;
}
