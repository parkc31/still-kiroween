import fc from 'fast-check';
import { fakeSnapshot } from '../../src/panel/fakes';
import { scan } from '../../src/panel/engine';
import { createInitialPanelState, reducePanelState } from '../../src/panel/state';

const scannedState = () => reducePanelState(createInitialPanelState(), {
  type: 'setScan',
  snapshot: fakeSnapshot,
  result: scan(fakeSnapshot),
  today: fakeSnapshot.scannedAt,
});

describe('panel state reducer', () => {
  it('resets session state when the demo sample changes', () => {
    const selected = reducePanelState(scannedState(), { type: 'select', ghostId: 'fake-dead-path' });
    const exorcised = reducePanelState(selected, { type: 'exorcise', ghostId: 'fake-dead-path' });
    const next = reducePanelState(exorcised, { type: 'selectSample', sampleId: 'christmas-ready' });

    expect(next).toEqual({
      sampleId: 'christmas-ready',
      snapshot: null,
      scan: null,
      today: null,
      runs: [],
      rotOffsetDays: 0,
      selectedGhostId: null,
      exorcisedGhostIds: [],
      exorcismHistory: [],
    });
  });

  it('stores copied runs and accepts only visible ghost selections', () => {
    const run = {
      runId: 'panel-1',
      spec: 'haunted-panel',
      agent: 'api-dev',
      model: 'Terra',
      state: 'working' as const,
      task: '2. reducer',
      iteration: 1,
      tasksDone: 1,
      tasksTotal: 2,
      startedAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:01:00Z',
    };
    const withRuns = reducePanelState(scannedState(), { type: 'setRuns', runs: [run] });
    const invalidSelection = reducePanelState(withRuns, { type: 'select', ghostId: 'missing' });
    const validSelection = reducePanelState(withRuns, { type: 'select', ghostId: 'fake-dead-path' });

    expect(withRuns.runs).toEqual([run]);
    expect(withRuns.runs[0]).not.toBe(run);
    expect(invalidSelection).toBe(withRuns);
    expect(validSelection.selectedGhostId).toBe('fake-dead-path');
  });

  it('keeps rot offsets monotonic for every sequence of ticks', () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: -30, max: 120 })), (offsets) => {
      const states = offsets.reduce(
        (history, offsetDays) => [
          ...history,
          reducePanelState(history.at(-1)!, { type: 'rotTick', offsetDays }),
        ],
        [scannedState()],
      );
      const observedOffsets = states.map((state) => state.rotOffsetDays);

      expect(observedOffsets.every((offset, index) => (
        index === 0 || observedOffsets[index - 1]! <= offset
      ))).toBe(true);
      expect(observedOffsets.at(-1)).toBe(Math.max(0, ...offsets));
    }));
  });

  it('resets rot playback without clearing session-only exorcisms', () => {
    const advanced = reducePanelState(scannedState(), { type: 'rotTick', offsetDays: 12 });
    const exorcised = reducePanelState(advanced, { type: 'exorcise', ghostId: 'fake-dead-path' });
    const reset = reducePanelState(exorcised, { type: 'resetRot' });

    expect(reset.rotOffsetDays).toBe(0);
    expect(reset.exorcisedGhostIds).toEqual(['fake-dead-path']);
  });

  it('restores the exact ghost list after exorcise then undo', () => {
    fc.assert(fc.property(fc.constantFrom('fake-dead-path', 'fake-legacy-hook'), (ghostId) => {
      const before = scannedState();
      const exorcised = reducePanelState(before, { type: 'exorcise', ghostId });
      const restored = reducePanelState(exorcised, { type: 'undo' });

      expect(exorcised.exorcisedGhostIds).toEqual([ghostId]);
      expect(restored.exorcisedGhostIds).toEqual(before.exorcisedGhostIds);
      expect(restored.exorcismHistory).toEqual(before.exorcismHistory);
    }));
  });
});
