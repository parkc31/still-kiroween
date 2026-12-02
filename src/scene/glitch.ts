import { mulberry32 } from './rng';

export const GLITCH_OFFSET = 2.5;
const DARK_FRAME_CHANCE = 0.05;
const BLOCK_CHARACTERS = ['▒', '░', '▓'] as const;

export interface GlitchOptions {
  /** Whether any haunting has reached the final stage. */
  final: boolean;
  /** Disables all temporal glitch effects when true. */
  reducedMotion: boolean;
  /** A caller-controlled, deterministic animation frame number. */
  phase: number;
  /** A stable scene or actor seed. */
  seed: number;
}

export interface GlitchFrame {
  active: boolean;
  redOffset: number;
  cyanOffset: number;
  corruptBadge: boolean;
  darkenFrame: boolean;
}

/**
 * Resolves the final-stage chromatic offsets and occasional dark frame without
 * reading wall-clock time or random state outside the supplied seed and phase.
 */
export function glitchAt(options: GlitchOptions): GlitchFrame {
  if (!options.final || options.reducedMotion) {
    return inactiveGlitch();
  }

  const random = mulberry32(seedForFrame(options.seed, options.phase));
  return {
    active: true,
    redOffset: GLITCH_OFFSET,
    cyanOffset: -GLITCH_OFFSET,
    corruptBadge: random() < 0.5,
    darkenFrame: random() < DARK_FRAME_CHANCE,
  };
}

/**
 * Replaces one deterministic badge glyph with a block character only when the
 * resolved frame calls for badge corruption.
 */
export function glitchBadgeText(text: string, frame: GlitchFrame, seed: number): string {
  if (!frame.corruptBadge || text.length === 0) {
    return text;
  }

  const characters = Array.from(text);
  const random = mulberry32(normaliseSeed(seed));
  const index = Math.floor(random() * characters.length);
  const replacement = BLOCK_CHARACTERS[Math.floor(random() * BLOCK_CHARACTERS.length)]!;

  return characters.map((character, characterIndex) => (
    characterIndex === index ? replacement : character
  )).join('');
}

function inactiveGlitch(): GlitchFrame {
  return {
    active: false,
    redOffset: 0,
    cyanOffset: 0,
    corruptBadge: false,
    darkenFrame: false,
  };
}

function seedForFrame(seed: number, phase: number): number {
  const frame = Number.isFinite(phase) ? Math.floor(phase) : 0;
  return (normaliseSeed(seed) ^ Math.imul(frame, 0x9e3779b9)) >>> 0;
}

function normaliseSeed(seed: number): number {
  return Number.isFinite(seed) ? Math.trunc(seed) >>> 0 : 0;
}
