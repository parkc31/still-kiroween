import type { AgentRuntime, RunStatus } from '../../src/contracts';
import { stepActors, type ActorState } from '../../src/scene/actors';
import { computeField } from '../../src/scene/field';

const FRAME_COUNT = 200;
const MAX_AVERAGE_FRAME_MS = 4;
const FRAME_DELTA_MS = 16;

const runtimes: readonly AgentRuntime[] = Array.from({ length: 6 }, (_, index) => ({
  agentId: `agent-${index + 1}`,
  run: createWorkingRun(`agent-${index + 1}`),
}));

const fieldOptions = {
  sources: [
    { x: 40, y: 42, spread: 0.8 },
    { x: 120, y: 42, spread: 0.7 },
    { x: 200, y: 42, spread: 0.6 },
    { x: 280, y: 42, spread: 0.5 },
    { x: 360, y: 42, spread: 0.4 },
    { x: 440, y: 42, spread: 0.3 },
    { x: 80, y: 82, spread: 0.2 },
    { x: 180, y: 82, spread: 0.15 },
  ],
  protectedAreas: runtimes.map((_, index) => ({
    x: 44 + index * 64,
    y: 188,
    width: 48,
    height: 78,
  })),
  cellSize: 4,
  reducedMotion: false,
  final: false,
};

describe('scene frame calculations', () => {
  it('averages at most 4ms for the field and actor state machine', () => {
    runFrames(1);

    const startedAt = performance.now();
    runFrames(FRAME_COUNT);
    const averageFrameMs = (performance.now() - startedAt) / FRAME_COUNT;

    expect(averageFrameMs).toBeLessThanOrEqual(MAX_AVERAGE_FRAME_MS);
  });
});

function runFrames(frameCount: number): void {
  Array.from({ length: frameCount }).reduce<ActorState[]>((actors, _, frame) => {
    computeField({ ...fieldOptions, phase: frame });
    return stepActors(actors, runtimes, FRAME_DELTA_MS, 42);
  }, []);
}

function createWorkingRun(agent: string): RunStatus {
  return {
    runId: `run-${agent}`,
    spec: 'haunted-room',
    agent,
    model: 'Terra',
    state: 'working',
    task: '9. performance test',
    iteration: 1,
    tasksDone: 8,
    tasksTotal: 9,
    startedAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  };
}
