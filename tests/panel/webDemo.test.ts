import { hauntingAt, scan } from '../../src/panel/engine';
import { addDays } from '../../src/panel/derive';
import { fakeSnapshot } from '../../src/panel/fakes';
import demoRunsJsonl from '../../src/samples/runs/demo.jsonl?raw';
import {
  ROT_DURATION_MS,
  assignRecordedRuns,
  createPipelineReplay,
  createRotPlayback,
  parsePipelineEvents,
  previewPipelineRuns,
  requiredRotOffsetDays,
} from '../../src/panel/webDemo';
import { demoSamples, findDemoSample } from '../../src/samples';
import { presentDemoPipelineAgents } from '../../src/samples/demoPipeline';

interface ScheduledTask {
  readonly callback: () => void;
  readonly delay: number;
  readonly handle: number;
}

function createFakeTimers() {
  let nextHandle = 0;
  let scheduled: readonly ScheduledTask[] = [];

  return {
    timers: {
      setTimeout(callback: () => void, delay: number): number {
        const handle = nextHandle;
        nextHandle += 1;
        scheduled = [...scheduled, { callback, delay, handle }];
        return handle;
      },
      clearTimeout(handle: number): void {
        scheduled = scheduled.filter((task) => task.handle !== handle);
      },
    },
    delays: () => scheduled.map((task) => task.delay),
    runAll: () => {
      const tasks = [...scheduled].sort((left, right) => left.delay - right.delay);
      scheduled = [];
      tasks.forEach((task) => task.callback());
    },
  };
}

describe('web demo helpers', () => {
  it('registers the available fake samples and keeps their snapshots isolated', () => {
    const haunted = findDemoSample('haunted-demo');
    const ready = findDemoSample('christmas-ready');

    expect(demoSamples.map((sample) => sample.id)).toEqual(['haunted-demo', 'christmas-ready', 'still-kiroween']);
    expect(haunted?.snapshot.isDemo).toBe(true);
    expect(ready?.snapshot.name).toBe('christmas-ready');
    expect(scan(ready!.snapshot).ghosts).toEqual([]);
    expect(ready?.snapshot.files).not.toBe(fakeSnapshot.files);
    expect(findDemoSample('still-kiroween')?.snapshot.isDemo).toBe(false);
  });

  it('uses an internally consistent Cute day-zero snapshot for all five findings', () => {
    const sample = findDemoSample('haunted-demo');
    const { scannedAt, lastModified } = sample!.snapshot;
    const result = scan(sample!.snapshot);
    const hauntings = result.ghosts.map((ghost) => hauntingAt(ghost, scannedAt));
    const targetOffset = requiredRotOffsetDays(result, scannedAt, hauntingAt);
    const finalDate = addDays(scannedAt, targetOffset);

    expect(new Set(Object.values(lastModified))).toEqual(new Set([scannedAt]));
    expect(result.ghosts).toHaveLength(5);
    expect(result.ghosts.every((ghost) => ghost.since === scannedAt)).toBe(true);
    expect(hauntings.every(({ stage, spread, final }) => (
      stage === 'cute' && spread === 0 && !final
    ))).toBe(true);
    expect(targetOffset).toBeGreaterThan(0);
    expect(result.ghosts.some((ghost) => hauntingAt(ghost, finalDate).final)).toBe(true);
  });

  it('maps recorded runs to English demo agents, tasks, models, and real task totals', () => {
    const sample = findDemoSample('haunted-demo');
    const scanResult = presentDemoPipelineAgents(scan(sample!.snapshot));
    const events = parsePipelineEvents(demoRunsJsonl);
    const preview = previewPipelineRuns(events, events.length);
    const runs = assignRecordedRuns(scanResult.agents, preview);

    expect(scanResult.agents.map((agent) => agent.displayName)).toEqual(['API Dev', 'Planner', 'Tester']);
    expect(runs).toEqual(expect.arrayContaining([
      expect.objectContaining({
        agent: 'api-dev',
        model: 'GPT-5.6 Terra',
        task: 'Parse rule files',
        tasksDone: 1,
        tasksTotal: 8,
      }),
      expect.objectContaining({
        agent: 'planner',
        model: 'GPT-5.6 Terra',
        task: 'Set engine boundary',
        tasksDone: 0,
        tasksTotal: 8,
      }),
      expect.objectContaining({
        agent: 'tester',
        model: 'GPT-5.6 Luna',
        task: 'Create workspace snapshot',
        tasksDone: 0,
        tasksTotal: 9,
      }),
    ]));
    expect(runs).toHaveLength(3);
    expect(runs.some((run) => /[ㄱ-ㅎ가-힣]/.test(run.task ?? ''))).toBe(false);
    expect(runs.some((run) => `${run.tasksDone}/${run.tasksTotal}` === '0/1')).toBe(false);
  });

  it('finds the first day when a ghost reaches the final stage', () => {
    expect(requiredRotOffsetDays(scan(fakeSnapshot), fakeSnapshot.scannedAt, (ghost, today) => {
      const final = today >= '2026-11-04';
      return {
        ghostId: ghost.id,
        stage: final ? 'scary' : 'cute',
        daysNeglected: 0,
        spread: final ? 1 : 0,
        final,
      };
    })).toBe(3);
    expect(requiredRotOffsetDays(scan(fakeSnapshot), fakeSnapshot.scannedAt, (ghost, today) => {
      const since = Date.parse(`${ghost.since}T00:00:00Z`);
      const current = Date.parse(`${today}T00:00:00Z`);
      const daysNeglected = Math.max(0, Math.floor((current - since) / (24 * 60 * 60 * 1000)));
      const spread = ghost.kind === 'possessing'
        ? Math.max(0, (daysNeglected - 7) * 0.022)
        : Math.max(0, (daysNeglected - 7) * 0.017);
      return {
        ghostId: ghost.id,
        stage: 'cute',
        daysNeglected,
        spread,
        final: spread >= 1,
      };
    })).toBe(53);
  });

  it('animates integer rot offsets over the fixed demo duration and can reset', () => {
    const fakeTimers = createFakeTimers();
    const offsets: number[] = [];
    let resets = 0;
    const playback = createRotPlayback({
      targetOffsetDays: 4,
      onTick: (offsetDays) => offsets.push(offsetDays),
      onReset: () => { resets += 1; },
      timers: fakeTimers.timers,
    });

    playback.play();
    expect(fakeTimers.delays()).toEqual([ROT_DURATION_MS / 4, ROT_DURATION_MS / 2, ROT_DURATION_MS * 0.75, ROT_DURATION_MS]);
    fakeTimers.runAll();
    playback.reset();

    expect(offsets).toEqual([1, 2, 3, 4]);
    expect(resets).toBe(1);
    expect(playback.state()).toBe('idle');
  });

  it('parses and replays valid pipeline events in compressed timestamp order', () => {
    const events = parsePipelineEvents([
      '{"ts":"2026-12-01T00:00:00Z","spec":"haunted-panel","agent":"panel-dev","model":"Terra","type":"loop_start","task":"5. demo"}',
      '{"ts":"2026-12-01T00:00:10Z","spec":"haunted-panel","agent":"panel-dev","model":"Terra","type":"task_done","task":"5. demo"}',
      '{"ts":"2026-12-01T00:00:20Z","spec":"haunted-panel","agent":"panel-dev","model":"Terra","type":"blocked","task":"6. detail"}',
      'not json',
    ].join('\n'));
    const fakeTimers = createFakeTimers();
    const frames: string[][] = [];
    const replay = createPipelineReplay({
      events,
      durationMs: 200,
      timers: fakeTimers.timers,
      onRuns: (runs) => frames.push(runs.map((run) => `${run.state}:${run.tasksDone}/${run.tasksTotal}`)),
    });

    replay.start();
    expect(fakeTimers.delays()).toEqual([0, 100, 200]);
    fakeTimers.runAll();

    expect(frames).toEqual([
      ['working:0/1'],
      ['done:1/1'],
      ['blocked:1/1'],
    ]);
  });

  it('returns no replay events for malformed JSONL records', () => {
    expect(parsePipelineEvents('{"ts":4}\n{}')).toEqual([]);
  });
});
