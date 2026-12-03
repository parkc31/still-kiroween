import { describe, expect, it } from 'vitest';
import {
  BURST_DURATION_MS,
  POKE_DURATION_MS,
  SHAKE_DURATION_MS,
  breathe,
  burstParticles,
  easeOutBack,
  hoverProgress,
  idleRoute,
  pokeSquash,
  possessionPull,
  propSway,
  shakeOffset,
  tremble,
} from '../../src/scene/motion';

describe('scene motion curves', () => {
  it('breathes while idle but stands perfectly still under reduced motion or while celebrating', () => {
    const samples = [0, 400, 800, 1200].map((time) => breathe('seated', time, 0, false).sy);
    expect(new Set(samples.map((value) => value.toFixed(4))).size).toBeGreaterThan(1);
    expect(samples.every((value) => Math.abs(value - 1) <= 0.02)).toBe(true);
    expect(breathe('seated', 650, 0, true)).toEqual({ sx: 1, sy: 1 });
    expect(breathe('celebrate', 650, 0, false)).toEqual({ sx: 1, sy: 1 });
  });

  it('pokes squash first, then settle exactly back to rest', () => {
    const early = pokeSquash(0.1);
    expect(early.sy).toBeLessThan(1);
    expect(early.sx).toBeGreaterThan(1);
    expect(pokeSquash(1)).toEqual({ sx: 1, sy: 1 });
    expect(pokeSquash(POKE_DURATION_MS)).toEqual({ sx: 1, sy: 1 });
    expect(pokeSquash(0)).toEqual({ sx: 1, sy: 1 });
  });

  it('derives idle routes and possession pull from explicit deterministic inputs', () => {
    expect(idleRoute(42, 5_000, false)).toEqual(idleRoute(42, 5_000, false));
    expect(idleRoute(42, 5_000, true)).toEqual({ x: 0, y: 0 });
    const pull = possessionPull({ x: 100, y: 200 }, { x: 100, y: 100 }, 0.5);
    expect(pull.x).toBeCloseTo(0, 10);
    expect(pull.y).toBeCloseTo(-3, 10);
    expect(possessionPull({ x: 0, y: 0 }, null, 1)).toEqual({ x: 0, y: 0 });
  });

  it('only shivers characters the rot actually covers', () => {
    expect(tremble(0, 500, 1, false)).toBe(0);
    expect(tremble(1, 500, 1, true)).toBe(0);
    expect(Math.abs(tremble(1, 500, 1, false))).toBeGreaterThan(0);
    expect(Math.abs(tremble(0.2, 500, 1, false))).toBeLessThan(Math.abs(tremble(1, 500, 1, false)) + 1e-9);
  });

  it('swings haunted props harder as they get scarier and leaves cute ones still', () => {
    expect(propSway('cute', 900, 0, false)).toBe(0);
    expect(propSway(null, 900, 0, false)).toBe(0);
    const peak = (stage: 'suspicious' | 'scary') => Math.max(...Array.from({ length: 60 }, (_, index) => Math.abs(propSway(stage, index * 50, 0, false))));
    expect(peak('scary')).toBeGreaterThan(peak('suspicious'));
    expect(propSway('scary', 900, 0, true)).toBe(0);
  });

  it('pops hover in with a small overshoot and ends at full size', () => {
    expect(easeOutBack(0)).toBeCloseTo(0, 10);
    expect(easeOutBack(1)).toBeCloseTo(1, 10);
    expect(Math.max(...Array.from({ length: 20 }, (_, index) => easeOutBack(index / 19)))).toBeGreaterThan(1);
    expect(hoverProgress(0, 10_000, false)).toBeCloseTo(1, 10);
    expect(hoverProgress(1_000, 1_000, true)).toBe(1);
  });

  it('shakes hardest at the start of an exorcism and stops at its end', () => {
    const start = Math.hypot(...Object.values(shakeOffset(10, false)));
    const late = Math.hypot(...Object.values(shakeOffset(SHAKE_DURATION_MS - 10, false)));
    expect(start).toBeGreaterThan(late);
    expect(shakeOffset(SHAKE_DURATION_MS, false)).toEqual({ x: 0, y: 0 });
    expect(shakeOffset(10, true)).toEqual({ x: 0, y: 0 });
  });

  it('bursts the same sparkles for the same seed, spreading out and fading away', () => {
    const origin = { x: 100, y: 50 };
    expect(burstParticles(7, origin, 300)).toEqual(burstParticles(7, origin, 300));
    const early = burstParticles(7, origin, 50);
    const late = burstParticles(7, origin, 700);
    const distance = (particles: typeof early) => Math.max(...particles.map((particle) => Math.hypot(particle.x - origin.x, particle.y - origin.y)));
    expect(distance(late)).toBeGreaterThan(distance(early));
    expect(late[0]!.alpha).toBeLessThan(early[0]!.alpha);
    expect(burstParticles(7, origin, BURST_DURATION_MS)).toEqual([]);
    expect(burstParticles(7, origin, -1)).toEqual([]);
  });
});
