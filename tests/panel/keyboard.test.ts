import { nextGhostId } from '../../src/panel/keyboard';

describe('panel keyboard navigation', () => {
  it('moves through visible ghosts in both directions and wraps at each end', () => {
    const ids = ['dead-path', 'legacy-hook', 'broken-hook'];

    expect(nextGhostId(ids, null, 'next')).toBe('dead-path');
    expect(nextGhostId(ids, null, 'previous')).toBe('broken-hook');
    expect(nextGhostId(ids, 'dead-path', 'previous')).toBe('broken-hook');
    expect(nextGhostId(ids, 'broken-hook', 'next')).toBe('dead-path');
    expect(nextGhostId(ids, 'legacy-hook', 'next')).toBe('broken-hook');
  });

  it('returns no target when no ghosts are visible', () => {
    expect(nextGhostId([], null, 'next')).toBeNull();
  });
});
