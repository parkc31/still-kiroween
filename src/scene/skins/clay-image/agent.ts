import type { AgentLook, AgentPose, SkinContext } from '../../../contracts';
import type { AgentGeometry } from '../../actorLayer';
import {
  POSSESSED_EYE_COLOR,
  POSSESSED_EYE_CORE_COLOR,
  possessedEyeBrightness,
  type PossessedEyeAppearance,
} from '../../possessedEyes';
import { softShadow } from '../clay/shapes';
import { elfAsset, elfId } from './elves';
import type { ImageLibrary } from './library';
import { elfSpriteGeometry } from './spriteGeometry';

const TAU = Math.PI * 2;
const EYE_RADIUS = 2.35;
const EYE_CORE_RADIUS = 0.7;

function drawElfLayer(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
): boolean {
  if (![x, y, frame].every(Number.isFinite)) return false;
  const image = library.get(elfAsset(elfId(look), pose));
  if (image === null) return false;
  const geometry = elfSpriteGeometry(look, pose, frame, c.reducedMotion);
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(
    image,
    x + geometry.image.x,
    y + geometry.image.y,
    geometry.image.width,
    geometry.image.height,
  );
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
  return drawElfLayer(c, library, look, x, y, pose, frame);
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
  return drawElfLayer(c, library, look, x, y, pose, frame);
}

/** Draws a restrained contact shadow on the stable floor, outside actor lift. */
export function drawElfShadow(
  c: SkinContext,
  library: ImageLibrary,
  look: AgentLook,
  x: number,
  y: number,
  pose: AgentPose,
  frame: number,
): boolean {
  if (![x, y, frame].every(Number.isFinite)) return false;
  if (library.get(elfAsset(elfId(look), pose)) === null) return false;
  const shadow = elfSpriteGeometry(look, pose, frame, c.reducedMotion).contactShadow;
  softShadow(c.ctx, x + shadow.x, y + shadow.y, shadow.width, shadow.height, shadow.alpha);
  return true;
}

/** Returns loaded sprite geometry for contamination coverage, eye coverage, and pointer hit mapping. */
export function measureElf(
  library: ImageLibrary,
  look: AgentLook,
  pose: AgentPose,
  frame: number,
  reducedMotion: boolean,
): AgentGeometry | null {
  if (library.get(elfAsset(elfId(look), pose)) === null) return null;
  const geometry = elfSpriteGeometry(look, pose, frame, reducedMotion);
  return {
    bounds: { ...geometry.bounds },
    head: { ...geometry.head },
    eyes: geometry.eyes.map((point) => ({ ...point })),
  };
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
  const alpha = possessedEyeBrightness(appearance, c.t, c.reducedMotion);
  if (alpha <= 0) return false;
  const geometry = elfSpriteGeometry(look, pose, frame, c.reducedMotion);
  const points = geometry.eyes.map((point) => ({ x: x + point.x, y: y + point.y }));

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
