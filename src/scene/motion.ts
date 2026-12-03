import type { AgentPose, Stage } from '../contracts';
import type { Point } from './layout';
import { mulberry32 } from './rng';

/**
 * Pure animation curves for the scene. Every function takes caller-owned time,
 * so the same inputs always draw the same frame.
 */

const TAU = Math.PI * 2;
export const POKE_DURATION_MS = 360;
export const HOVER_IN_MS = 180;
export const SHAKE_DURATION_MS = 320;
export const BURST_DURATION_MS = 900;
const BURST_PARTICLES = 16;
const IDLE_ROUTE_MS = 18_000;
const IDLE_MIN_X = 14;
const IDLE_X_VARIATION = 10;
const IDLE_MIN_Y = 3;
const IDLE_Y_VARIATION = 5;
const MAX_POSSESSION_PULL = 6;

export interface Squash {
  readonly sx: number;
  readonly sy: number;
}

const REST: Squash = { sx: 1, sy: 1 };

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Overshoots slightly past 1 and settles back, for pop-in. */
export function easeOutBack(progress: number): number {
  const p = clamp01(progress);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
}

export function easeOutCubic(progress: number): number {
  return 1 - (1 - clamp01(progress)) ** 3;
}

const BREATH: Readonly<Record<AgentPose, { amount: number; periodMs: number }>> = {
  seated: { amount: 0.018, periodMs: 2600 },
  waiting: { amount: 0.016, periodMs: 2200 },
  working: { amount: 0.01, periodMs: 1400 },
  blocked: { amount: 0.026, periodMs: 3600 },
  celebrate: { amount: 0, periodMs: 1000 },
};

/** Idle breathing: stretch up while narrowing slightly, so volume reads as constant. */
export function breathe(pose: AgentPose, timeMs: number, index: number, reducedMotion: boolean): Squash {
  const { amount, periodMs } = BREATH[pose];
  if (reducedMotion || amount === 0 || !Number.isFinite(timeMs)) return REST;
  const wave = Math.sin((timeMs / periodMs) * TAU + index * 1.3);
  return { sx: 1 - amount * 0.6 * wave, sy: 1 + amount * wave };
}

/** A click "poke": squash, rebound into a stretch, settle exactly at rest. */
export function pokeSquash(progress: number): Squash {
  const p = clamp01(progress);
  if (p >= 1 || p <= 0) return REST;
  const wobble = Math.sin(p * Math.PI * 2.5) * (1 - p) ** 1.5;
  return { sx: 1 + 0.12 * wobble, sy: 1 - 0.16 * wobble };
}

export function combineSquash(a: Squash, b: Squash): Squash {
  return { sx: a.sx * b.sx, sy: a.sy * b.sy };
}

/** A slow seeded figure-eight used by agents that are not assigned work. */
export function idleRoute(seed: number, timeMs: number, reducedMotion: boolean): Point {
  if (reducedMotion || !Number.isFinite(timeMs)) return { x: 0, y: 0 };
  const random = mulberry32(seed);
  const phase = random() * TAU;
  const radiusX = IDLE_MIN_X + random() * IDLE_X_VARIATION;
  const radiusY = IDLE_MIN_Y + random() * IDLE_Y_VARIATION;
  const angle = phase + (Math.max(0, timeMs) / IDLE_ROUTE_MS) * TAU;
  return {
    x: Math.sin(angle) * radiusX,
    y: -Math.abs(Math.sin(angle * 2)) * radiusY,
  };
}

/** Pulls a possessed character a few pixels toward the rule prop that owns it. */
export function possessionPull(from: Point, to: Point | null, spread: number): Point {
  if (to === null || !Number.isFinite(spread) || spread <= 0) return { x: 0, y: 0 };
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return { x: 0, y: 0 };
  const amount = Math.min(1, spread) * MAX_POSSESSION_PULL;
  return { x: (dx / distance) * amount, y: (dy / distance) * amount };
}

/** Horizontal shiver that grows with how much of the character the rot covers. */
export function tremble(amount: number, timeMs: number, index: number, reducedMotion: boolean): number {
  const strength = clamp01(amount);
  if (reducedMotion || strength === 0 || !Number.isFinite(timeMs)) return 0;
  return strength * (1.1 * Math.sin(timeMs / 37 + index * 1.7) + 0.5 * Math.sin(timeMs / 23 + index));
}

const SWAY: Readonly<Record<Stage, number>> = { cute: 0, suspicious: 0.025, scary: 0.06 };

/** Rule props swing on their wall hook; only haunted props move. */
export function propSway(stage: Stage | null, timeMs: number, index: number, reducedMotion: boolean): number {
  const amplitude = stage === null ? 0 : SWAY[stage];
  if (reducedMotion || amplitude === 0 || !Number.isFinite(timeMs)) return 0;
  const speed = stage === 'scary' ? 380 : 620;
  return amplitude * Math.sin(timeMs / speed + index * 2.1);
}

/** 0 → 1 pop-in progress since the pointer entered a target. */
export function hoverProgress(sinceMs: number, nowMs: number, reducedMotion: boolean): number {
  if (reducedMotion) return 1;
  return easeOutBack((nowMs - sinceMs) / HOVER_IN_MS);
}

/** Screen-shake offset for one exorcism, decaying as trauma squared. */
export function shakeOffset(ageMs: number, reducedMotion: boolean): Point {
  if (reducedMotion || !Number.isFinite(ageMs) || ageMs < 0 || ageMs >= SHAKE_DURATION_MS) return { x: 0, y: 0 };
  const trauma = 1 - ageMs / SHAKE_DURATION_MS;
  const amplitude = 2.6 * trauma * trauma;
  return { x: amplitude * Math.sin(ageMs * 0.11), y: amplitude * 0.6 * Math.sin(ageMs * 0.17 + 1) };
}

export interface Particle {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly alpha: number;
  readonly hue: 'gold' | 'white' | 'mint';
}

const HUES = ['gold', 'white', 'gold', 'mint'] as const;

/** Seeded sparkle burst that flies out from a prop, falls a little, and fades. */
export function burstParticles(seed: number, origin: Point, ageMs: number): readonly Particle[] {
  const progress = ageMs / BURST_DURATION_MS;
  if (!Number.isFinite(progress) || progress < 0 || progress >= 1) return [];
  const random = mulberry32(seed);
  const travel = easeOutCubic(progress);
  const alpha = (1 - progress) ** 1.2;
  return Array.from({ length: BURST_PARTICLES }, (_, index) => {
    const angle = (index / BURST_PARTICLES) * TAU + random() * 0.5;
    const speed = 16 + random() * 22;
    const size = 1.8 + random() * 2.2;
    return {
      x: origin.x + Math.cos(angle) * speed * travel,
      y: origin.y + Math.sin(angle) * speed * travel + 12 * progress * progress,
      size: size * (1 - progress * 0.5),
      alpha,
      hue: HUES[index % HUES.length] ?? 'gold',
    };
  });
}

/** Stable 32-bit hash so each ghost gets its own burst pattern. */
export function hashSeed(text: string): number {
  return [...text].reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16_777_619) >>> 0, 2_166_136_261);
}
