import { fakeExorcise as exorcise, fakeHauntingAt as hauntingAt, fakeScan as scan, fakeSnapshot } from '../../src/panel/fakes';

describe('panel fake engine', () => {
  it('returns a deterministic demo scan with agents and evidence', () => {
    const firstResult = scan(fakeSnapshot);
    const secondResult = scan(fakeSnapshot);

    expect(firstResult).toEqual(secondResult);
    expect(firstResult.repo).toBe('north-pole/gift-tracker');
    expect(firstResult.isDemo).toBe(true);
    expect(firstResult.agents.map((agent) => agent.id)).toEqual(['kiro', 'api-dev', 'tester']);
    expect(firstResult.ghosts.map((ghost) => ghost.evidence[0]?.code)).toEqual([
      'dead-path',
      'legacy-hook',
    ]);
  });

  it('calculates deterministic haunting progression from explicit dates', () => {
    const deadPathGhost = scan(fakeSnapshot).ghosts[0];
    expect(deadPathGhost).toBeDefined();

    const haunting = hauntingAt(deadPathGhost!, '2026-11-21');

    expect(haunting).toMatchObject({
      ghostId: 'fake-dead-path',
      daysNeglected: 20,
      stage: 'suspicious',
      final: false,
    });
    expect(haunting.spread).toBeCloseTo(0.286);
  });

  it('returns a reviewable session-only exorcism fix', () => {
    const ghost = scan(fakeSnapshot).ghosts[0];
    expect(ghost).toBeDefined();

    const fix = exorcise(ghost!, fakeSnapshot);

    expect(fix.ghostId).toBe('fake-dead-path');
    expect(fix.diff).toContain('.kiro/steering/code-style.md');
    expect(fix.edits).toEqual([
      { file: '.kiro/steering/code-style.md', line: 1, newText: null },
    ]);
  });
});
