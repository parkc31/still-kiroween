import type { AgentLook, AgentPose, SkinContext } from '../../../contracts';
import { softShadow } from '../clay/shapes';
import type { ImageLibrary } from './library';
import { PEBBLE_LOOP, agentAccent, charmAsset, mascotAsset, mascotFamily, pebbleVariant } from './mascots';

const TAU = Math.PI * 2;
/** Source images are 256x384 at 4x the logical scene resolution. */
const SOURCE_WIDTH = 256;
const SOURCE_HEIGHT = 384;
const LOGICAL_SCALE = 0.25;
/** Feet rest 16 source pixels above the bottom edge. */
const BASELINE_PAD = 16;
const CHARM_SIZE = 15;
const SCARF_WIDTH = 21;
const SCARF_HEIGHT = 4;
const SCARF_Y: Readonly<Record<AgentPose, number>> = {
  seated: 58,
  working: 55,
  celebrate: 55,
  blocked: 58,
  waiting: 55,
};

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
  const charm = library.get(charmAsset(pebbleVariant(look.model)));
  if (charm === null) return;
  const loop = PEBBLE_LOOP[pose];
  const x = left + loop.x * LOGICAL_SCALE;
  const y = top + loop.y * LOGICAL_SCALE;
  c.ctx.drawImage(charm, x - CHARM_SIZE / 2, y - 1.5, CHARM_SIZE, CHARM_SIZE);
}

function drawAgentAccent(c: SkinContext, look: AgentLook, pose: AgentPose, left: number, top: number): void {
  const x = left + SOURCE_WIDTH * LOGICAL_SCALE / 2;
  const y = top + SCARF_Y[pose];
  const tailOnRight = Math.abs(Math.trunc(look.index)) % 2 === 0;
  c.ctx.save();
  c.ctx.globalAlpha = 0.94;
  c.ctx.fillStyle = agentAccent(look.index);
  c.ctx.fillRect(x - SCARF_WIDTH / 2, y, SCARF_WIDTH, SCARF_HEIGHT);
  c.ctx.fillRect(x + (tailOnRight ? 5 : -9), y + SCARF_HEIGHT, 4, 7);
  c.ctx.restore();
}

function placement(c: SkinContext, x: number, y: number, pose: AgentPose, frame: number) {
  const lift = c.reducedMotion ? 0 : hop(pose, frame);
  const width = SOURCE_WIDTH * LOGICAL_SCALE;
  const height = SOURCE_HEIGHT * LOGICAL_SCALE;
  return { lift, width, height, left: x - width / 2, top: y + BASELINE_PAD * LOGICAL_SCALE - height + lift };
}

function drawMascotLayer(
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
  const family = mascotFamily(look);
  const healthy = library.get(mascotAsset(family, pose));
  const image = haunted ? library.get(mascotAsset(family, pose, true)) : healthy;
  if (healthy === null || image === null) return false;
  const box = placement(c, x, y, pose, frame);
  if (!haunted) softShadow(c.ctx, x, y - 1.5, shadowWidth(pose) + box.lift * 2, 5, pose === 'celebrate' ? 0.24 : 0.3);
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(image, box.left, box.top, box.width, box.height);
  if (!haunted) drawAgentAccent(c, look, pose, box.left, box.top);
  if (!haunted && family === 'pebble') drawCharm(c, library, look, pose, box.left, box.top);
  return true;
}

/** Draws the healthy mascot, or false so the caller can use the code fallback. */
export function drawMascot(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
): boolean {
  return drawMascotLayer(c, library, look, x, y, pose, frame, false);
}

/** Draws the pixel-aligned horror variant, intended to be clipped to haunted cells. */
export function drawHauntedMascot(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
): boolean {
  return drawMascotLayer(c, library, look, x, y, pose, frame, true);
}
