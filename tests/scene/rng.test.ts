import { mulberry32 } from '../../src/scene/rng';

describe('mulberry32', () => {
  it('replays the same sequence for the same seed', () => {
    const first = mulberry32(42);
    const second = mulberry32(42);

    const firstValues = Array.from({ length: 8 }, () => first());
    const secondValues = Array.from({ length: 8 }, () => second());

    expect(firstValues).toEqual(secondValues);
  });

  it('returns values inside the unit interval', () => {
    const random = mulberry32(7);
    const values = Array.from({ length: 100 }, () => random());

    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
  });

  it('varies the sequence when the seed changes', () => {
    const first = mulberry32(1);
    const second = mulberry32(2);

    expect(first()).not.toBe(second());
  });
});
