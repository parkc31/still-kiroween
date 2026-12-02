import {
  EXORCISM_DURATION_MS,
  exorcismAt,
  isExorcismCellVisible,
} from '../../src/scene/exorcismFx';

describe('exorcismAt', () => {
  it('completes at 800ms and clamps invalid elapsed time to the effect start', () => {
    expect(exorcismAt('ghost-1', -1)).toEqual({
      ghostId: 'ghost-1',
      progress: 0,
      complete: false,
    });
    expect(exorcismAt('ghost-1', EXORCISM_DURATION_MS / 2)).toEqual({
      ghostId: 'ghost-1',
      progress: 0.5,
      complete: false,
    });
    expect(exorcismAt('ghost-1', EXORCISM_DURATION_MS)).toEqual({
      ghostId: 'ghost-1',
      progress: 1,
      complete: true,
    });
  });
});

describe('isExorcismCellVisible', () => {
  it('clears outer cells before inner cells and removes the source at completion', () => {
    const source = { x: 100, y: 100 };
    const middle = exorcismAt('ghost-1', EXORCISM_DURATION_MS / 2);

    expect(isExorcismCellVisible({ x: 100, y: 100 }, source, 100, middle)).toBe(true);
    expect(isExorcismCellVisible({ x: 175, y: 100 }, source, 100, middle)).toBe(false);
    expect(isExorcismCellVisible(
      { x: 100, y: 100 },
      source,
      100,
      exorcismAt('ghost-1', EXORCISM_DURATION_MS),
    )).toBe(false);
  });

  it('does not render a cleanup mask with an invalid radius', () => {
    expect(isExorcismCellVisible(
      { x: 100, y: 100 },
      { x: 100, y: 100 },
      0,
      exorcismAt('ghost-1', 0),
    )).toBe(false);
  });
});
