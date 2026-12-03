import type { AgentLook, AgentPose } from '../../../contracts';
import type { AgentGeometry } from '../../actorLayer';
import type { Point, Rect } from '../../layout';
import { elfEyePoints, elfId } from './elves';
import {
  ELF_SOURCE_HEIGHT,
  ELF_SOURCE_WIDTH,
  elfSpriteMetrics,
  type SourceRect,
} from './spriteMetrics';

const TAU = Math.PI * 2;
export const ELF_LOGICAL_SCALE = 0.25;
export const ELF_CELEBRATE_FLOOR_GAP = 12 * ELF_LOGICAL_SCALE;

export interface ElfSpriteGeometry extends AgentGeometry {
  readonly image: Rect;
  readonly eyes: readonly [Point, Point];
  readonly contactShadow: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly alpha: number;
  };
}

/** One source-to-destination path shared by the sprite, overlays, shadow, and hit geometry. */
export function elfSpriteGeometry(
  look: AgentLook,
  pose: AgentPose,
  frame: number,
  reducedMotion: boolean,
): ElfSpriteGeometry {
  const metrics = elfSpriteMetrics(elfId(look), pose);
  const image = imageRect(metrics.support.y, pose, frame, reducedMotion);
  const bounds = mapSourceRect(image, metrics.alphaBounds);
  const support = mapSourceRect(image, metrics.support);
  const eyePoints = elfEyePoints(look, pose).map((point) => mapSourcePoint(image, point)) as [Point, Point];
  const shadowWidth = clamp(support.width * 0.72, 16, 28);

  return {
    image,
    bounds,
    head: { x: bounds.x + bounds.width / 2, y: bounds.y },
    eyes: eyePoints,
    contactShadow: {
      x: support.x + support.width / 2,
      y: 0,
      width: shadowWidth,
      height: 3.5,
      alpha: pose === 'celebrate' ? 0.18 : 0.24,
    },
  };
}

function imageRect(
  supportY: number,
  pose: AgentPose,
  frame: number,
  reducedMotion: boolean,
): Rect {
  const lift = reducedMotion ? 0 : animatedLift(pose, frame);
  const floorGap = pose === 'celebrate' ? ELF_CELEBRATE_FLOOR_GAP : 0;
  return {
    x: -(ELF_SOURCE_WIDTH * ELF_LOGICAL_SCALE) / 2,
    y: lift - floorGap - supportY * ELF_LOGICAL_SCALE,
    width: ELF_SOURCE_WIDTH * ELF_LOGICAL_SCALE,
    height: ELF_SOURCE_HEIGHT * ELF_LOGICAL_SCALE,
  };
}

function animatedLift(pose: AgentPose, frame: number): number {
  if (!Number.isFinite(frame)) return 0;
  const wave = Math.abs(Math.sin(frame * TAU));
  if (pose === 'celebrate') return -wave * 1.5;
  if (pose === 'working') return -wave * 0.75;
  return 0;
}

function mapSourceRect(image: Rect, source: SourceRect): Rect {
  return {
    x: image.x + source.x * ELF_LOGICAL_SCALE,
    y: image.y + source.y * ELF_LOGICAL_SCALE,
    width: source.width * ELF_LOGICAL_SCALE,
    height: source.height * ELF_LOGICAL_SCALE,
  };
}

function mapSourcePoint(image: Rect, source: Point): Point {
  return {
    x: image.x + source.x * ELF_LOGICAL_SCALE,
    y: image.y + source.y * ELF_LOGICAL_SCALE,
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
