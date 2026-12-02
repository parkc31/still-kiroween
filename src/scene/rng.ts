/** A deterministic pseudo-random generator for scene animation. */
export type SeededRandom = () => number;

const UINT32_RANGE = 4_294_967_296;

/**
 * Returns a Mulberry32 generator that produces the same sequence for a seed.
 */
export function mulberry32(seed: number): SeededRandom {
  let state = normaliseSeed(seed);

  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / UINT32_RANGE;
  };
}

function normaliseSeed(seed: number): number {
  if (!Number.isFinite(seed)) {
    return 0;
  }

  return Math.trunc(seed) >>> 0;
}
