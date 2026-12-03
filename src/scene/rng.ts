/** A deterministic pseudo-random generator for scene animation. */
export type SeededRandom = () => number;

const UINT32_RANGE = 4_294_967_296;
const FNV_OFFSET_BASIS = 2_166_136_261;
const FNV_PRIME = 16_777_619;

/** Stable 32-bit hash for deriving scene seeds from repository identifiers. */
export function hashSeed(text: string): number {
  return [...text].reduce(
    (hash, character) => Math.imul(hash ^ character.charCodeAt(0), FNV_PRIME) >>> 0,
    FNV_OFFSET_BASIS,
  );
}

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
