import type { AgentRuntime, RunStatus } from '../../src/contracts';
import { stepActors, type ActorState } from '../../src/scene/actors';

const SEED = 42;

function runtime(state: RunStatus['state'] | 'stalled' | null, agentId = 'scene-dev'): AgentRuntime {
  if (state === null) {
    return { agentId, run: null };
  }

  return {
    agentId,
    run: {
      runId: 'run-1',
      spec: 'haunted-room',
      agent: agentId,
      model: 'Terra',
      state: state as RunStatus['state'],
      task: '5. actor states',
      iteration: 1,
      tasksDone: 4,
      tasksTotal: 9,
      startedAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    },
  };
}

describe('stepActors', () => {
  it('maps every runner state to its required character pose', () => {
    const cases: ReadonlyArray<readonly [RunStatus['state'] | 'stalled' | null, string]> = [
      [null, 'seated'],
      ['idle', 'seated'],
      ['stopped', 'seated'],
      ['working', 'working'],
      ['done', 'celebrate'],
      ['blocked', 'blocked'],
      ['stalled', 'blocked'],
      ['waiting', 'waiting'],
    ];

    for (const [runState, pose] of cases) {
      const [actor] = stepActors([], [runtime(runState)], 0, SEED);
      expect(actor?.pose).toBe(pose);
    }
  });

  it('celebrates for 1.2 seconds after entering done then returns to seated', () => {
    const working = stepActors([], [runtime('working')], 100, SEED);
    const completed = stepActors(working, [runtime('done')], 100, SEED);
    const almostFinished = stepActors(completed, [runtime('done')], 1_199, SEED);
    const settled = stepActors(almostFinished, [runtime('done')], 1, SEED);

    expect(completed[0]).toMatchObject({ pose: 'celebrate', elapsedMs: 0, frame: 0 });
    expect(almostFinished[0]).toMatchObject({ pose: 'celebrate', elapsedMs: 1_199 });
    expect(settled[0]).toMatchObject({ pose: 'seated', elapsedMs: 1_200 });
  });

  it('moves working actors only inside a tight deterministic lift around their desk', () => {
    const initial = stepActors([], [runtime('working')], 0, SEED);
    const samples = Array.from({ length: 15 }, (_, index) => (
      stepActors(initial, [runtime('working')], index * 100, SEED)[0]!
    ));

    expect(initial[0]?.position).not.toEqual({ x: 0, y: 0 });
    expect(samples[3]?.position).not.toEqual(initial[0]?.position);
    for (const sample of samples) {
      expect(Math.abs(sample.position.x)).toBeLessThanOrEqual(2);
      expect(sample.position.y).toBeGreaterThanOrEqual(-1);
      expect(sample.position.y).toBeLessThanOrEqual(0);
    }
  });

  it('walks idle actors slowly and returns the same frame for the same inputs', () => {
    const initial = stepActors([], [runtime(null)], 0, SEED);
    const first = stepActors(initial, [runtime(null)], 4_500, SEED);
    const second = stepActors(initial, [runtime(null)], 4_500, SEED);

    expect(first).toEqual(second);
    expect(first[0]?.position).not.toEqual(initial[0]?.position);
    expect(Math.abs(first[0]?.position.x ?? Infinity)).toBeLessThanOrEqual(2);
    expect(first[0]?.position.y ?? Infinity).toBeLessThanOrEqual(0);
    expect(first[0]?.position.y ?? -Infinity).toBeGreaterThanOrEqual(-1);
  });

  it('returns identical states for identical runtime sequences, deltas, and seed', () => {
    const sequence: ReadonlyArray<readonly [RunStatus['state'] | null, number]> = [
      ['working', 0],
      ['working', 160],
      ['done', 200],
      ['done', 1_200],
      ['waiting', 40],
      [null, 40],
    ];

    const first = runSequence(sequence, SEED);
    const second = runSequence(sequence, SEED);

    expect(first).toEqual(second);
  });
});

function runSequence(
  sequence: ReadonlyArray<readonly [RunStatus['state'] | null, number]>,
  seed: number,
): ActorState[] {
  return sequence.reduce<ActorState[]>(
    (previous, [state, deltaMs]) => stepActors(previous, [runtime(state)], deltaMs, seed),
    [],
  );
}
