import type { HauntingAtFn, ScanResult } from '../../src/contracts';
import { derivePanel, hauntChromeRatio, hauntRatio, withHauntOverride } from '../../src/panel/derive';
import { fakeScan as scan, fakeSnapshot } from '../../src/panel/fakes';
import { createInitialPanelState, reducePanelState } from '../../src/panel/state';

const testHauntingAt: HauntingAtFn = (ghost, today) => ({
  ghostId: ghost.id,
  stage: ghost.id === 'fake-legacy-hook' ? 'scary' : 'suspicious',
  daysNeglected: today === '2026-11-05' ? 4 : 0,
  spread: ghost.id === 'fake-legacy-hook' ? 1 : 0.2,
  final: ghost.id === 'fake-legacy-hook',
});

function scanWithUnaffectedAgent(): ScanResult {
  const result = scan(fakeSnapshot);
  return {
    ...result,
    agents: [
      ...result.agents.map((agent) => (
        agent.id === 'api-dev' ? { ...agent, resources: [...agent.resources] } : agent
      )),
      { id: 'observer', displayName: 'Observer', resources: [], isDefault: false },
    ],
    ghosts: result.ghosts.map((ghost) => (
      ghost.id === 'fake-dead-path'
        ? { ...ghost, possesses: ['api-dev'] }
        : { ...ghost, possesses: [...ghost.possesses] }
    )),
  };
}

function stateWithScan() {
  return reducePanelState(createInitialPanelState(), {
    type: 'setScan',
    snapshot: fakeSnapshot,
    result: scanWithUnaffectedAgent(),
    today: '2026-11-01',
  });
}

describe('panel derived values', () => {
  it('converts the header percentage into a bounded haunt CSS value', () => {
    expect(hauntRatio(-10)).toBe(0);
    expect(hauntRatio(65)).toBe(0.65);
    expect(hauntRatio(120)).toBe(1);
    expect(hauntChromeRatio(39)).toBe(0);
    expect(hauntChromeRatio(40)).toBe(0);
    expect(hauntChromeRatio(70)).toBeCloseTo(0.5);
    expect(hauntChromeRatio(100)).toBe(1);
  });

  it('sorts ghosts by stage and exposes the final-stage agent warning', () => {
    const derived = derivePanel(stateWithScan(), testHauntingAt);
    const observer = derived.agents.find(({ agent }) => agent.id === 'observer');
    const affectedAgent = derived.agents.find(({ agent }) => agent.id === 'api-dev');

    expect(derived.ghosts.map(({ ghost }) => ghost.id)).toEqual([
      'fake-legacy-hook',
      'fake-dead-path',
    ]);
    expect(derived.hauntedPercent).toBe(100);
    expect(derived.isFinalStage).toBe(true);
    expect(observer?.notDirectlyAffected).toBe(true);
    expect(affectedAgent?.notDirectlyAffected).toBe(false);
  });

  it('advances its explicit date by the monotonic rot offset', () => {
    const state = reducePanelState(stateWithScan(), { type: 'rotTick', offsetDays: 4 });
    const derived = derivePanel(state, testHauntingAt);

    expect(derived.today).toBe('2026-11-05');
    expect(derived.ghosts.every(({ haunting }) => haunting.daysNeglected === 4)).toBe(true);
  });

  it('forces every haunting to the screenshot spread and enters final at 0.85', () => {
    const base = derivePanel(stateWithScan(), testHauntingAt);
    const middle = withHauntOverride(base, 0.4);
    const final = withHauntOverride(base, 0.85);

    expect(withHauntOverride(base, Number.NaN)).toBe(base);
    expect(middle.hauntedPercent).toBe(40);
    expect(middle.isFinalStage).toBe(false);
    expect(middle.ghosts.every(({ haunting }) => (
      haunting.spread === 0.4 && haunting.stage === 'scary' && !haunting.final
    ))).toBe(true);
    expect(final.hauntedPercent).toBe(85);
    expect(final.isFinalStage).toBe(true);
    expect(final.ghosts.every(({ haunting }) => haunting.spread === 0.85 && haunting.final)).toBe(true);
  });

  it('keeps a clear repository clear under the screenshot override', () => {
    const clearState = reducePanelState(
      reducePanelState(stateWithScan(), { type: 'exorcise', ghostId: 'fake-dead-path' }),
      { type: 'exorcise', ghostId: 'fake-legacy-hook' },
    );
    const clear = derivePanel(clearState, testHauntingAt);

    expect(withHauntOverride(clear, 1)).toBe(clear);
  });

  it('removes session-only exorcisms from derived rows and restores clear state', () => {
    const withoutDeadPath = reducePanelState(stateWithScan(), {
      type: 'exorcise',
      ghostId: 'fake-dead-path',
    });
    const clearState = reducePanelState(
      reducePanelState(withoutDeadPath, { type: 'exorcise', ghostId: 'fake-legacy-hook' }),
      { type: 'select', ghostId: null },
    );

    expect(derivePanel(withoutDeadPath, testHauntingAt).ghosts).toHaveLength(1);
    expect(derivePanel(clearState, testHauntingAt)).toMatchObject({
      ghosts: [],
      hauntedPercent: 0,
      isFinalStage: false,
      isClear: true,
    });
  });
});
