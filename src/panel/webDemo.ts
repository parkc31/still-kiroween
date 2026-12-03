import type { AgentInfo, HauntingAtFn, PipelineEvent, RunStatus, ScanResult } from '../contracts';
import { presentDemoPipelineRuns } from '../samples/demoPipeline';
import { addDays } from './derive';

export const ROT_DURATION_MS = 20_000;
export const MAX_ROT_OFFSET_DAYS = 3650;

export interface DemoTimers {
  setTimeout(callback: () => void, delay: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface RotPlaybackOptions {
  targetOffsetDays: number;
  onTick(offsetDays: number): void;
  onReset(): void;
  durationMs?: number;
  timers?: DemoTimers;
}

export interface RotPlayback {
  play(): void;
  reset(): void;
  state(): 'idle' | 'playing' | 'complete';
  destroy(): void;
}

export interface PipelineReplayOptions {
  events: readonly PipelineEvent[];
  onRuns(runs: readonly RunStatus[]): void;
  durationMs?: number;
  timers?: DemoTimers;
}

export interface PipelineReplay {
  start(): void;
  stop(): void;
}

/**
 * Selects a recorded active frame for the web demo's first paint.
 * The returned data comes only from the bundled recording, not invented demo state.
 */
export function previewPipelineRuns(events: readonly PipelineEvent[], maxRuns: number): readonly RunStatus[] {
  const frames = events.map((_, index) => runsFromEvents(events.slice(0, index + 1)));
  const activeFrames = frames.map(liveRuns).filter((runs) => runs.length > 0);
  const preview = activeFrames.find((runs) => runs.length >= maxRuns)
    ?? mostActiveFrame(activeFrames);
  return preview.slice(0, Math.max(0, maxRuns));
}

/**
 * Connects the bundled recording to the haunted-demo's visible agents.
 * Host runs bypass this web-demo adapter and keep their original identities.
 */
export function assignRecordedRuns(
  agents: readonly AgentInfo[],
  recordedRuns: readonly RunStatus[],
): readonly RunStatus[] {
  return presentDemoPipelineRuns(agents, recordedRuns);
}

const EVENT_TYPES = new Set<PipelineEvent['type']>([
  'loop_start', 'iteration_start', 'task_done', 'blocked', 'stalled', 'timeout',
  'waiting_merge', 'loop_done', 'human', 'verified', 'verify_failed', 'verify_fixed',
  'scope_violation', 'fatal', 'preflight_failed', 'integrity_violation',
  'design_eval_start', 'design_eval_pass', 'design_eval_fail', 'design_eval_skipped',
  'design_eval_giveup',
]);

/** Starts the judge demo before any finding has aged beyond the cute grace period. */
export function cuteDemoStartDate(scan: ScanResult, fallback: string): string {
  const first = scan.ghosts[0]?.since;
  if (first === undefined) return fallback;
  return scan.ghosts.reduce(
    (earliest, ghost) => ghost.since < earliest ? ghost.since : earliest,
    first,
  );
}

/** Returns the first future day that makes any spreading ghost reach its final stage. */
export function requiredRotOffsetDays(
  scan: ScanResult,
  scannedAt: string,
  hauntingAt: HauntingAtFn,
): number {
  for (let offset = 0; offset <= MAX_ROT_OFFSET_DAYS; offset += 1) {
    const today = addDays(scannedAt, offset);
    if (scan.ghosts.some((ghost) => hauntingAt(ghost, today).final)) return offset;
  }
  return 0;
}

/** Creates the deterministic 20-second web-demo rot animation. */
export function createRotPlayback(options: RotPlaybackOptions): RotPlayback {
  const target = boundedInteger(options.targetOffsetDays, MAX_ROT_OFFSET_DAYS);
  const duration = validDuration(options.durationMs ?? ROT_DURATION_MS);
  const timers = options.timers ?? browserTimers();
  let handles: readonly unknown[] = [];
  let playbackState: 'idle' | 'playing' | 'complete' = 'idle';

  return {
    play: () => {
      if (playbackState !== 'idle' || target === 0) return;
      playbackState = 'playing';
      handles = createRotHandles(target, duration, timers, options.onTick, () => {
        playbackState = 'complete';
      });
    },
    reset: () => {
      clearHandles(handles, timers);
      handles = [];
      playbackState = 'idle';
      options.onReset();
    },
    state: () => playbackState,
    destroy: () => {
      clearHandles(handles, timers);
      handles = [];
    },
  };
}

/** Parses generated JSONL replay data while rejecting malformed records. */
export function parsePipelineEvents(jsonl: string): readonly PipelineEvent[] {
  return jsonl.split(/\r?\n/).reduce<readonly PipelineEvent[]>((events, line) => {
    if (line.trim() === '') return events;
    const event = parsePipelineEvent(line);
    return event === null ? events : [...events, event];
  }, []);
}

/** Replays recorded pipeline events in timestamp order, compressed into one duration. */
export function createPipelineReplay(options: PipelineReplayOptions): PipelineReplay {
  const events = [...options.events].sort(compareEvents);
  const timers = options.timers ?? browserTimers();
  const duration = validDuration(options.durationMs ?? ROT_DURATION_MS);
  let handles: readonly unknown[] = [];

  return {
    start: () => {
      if (handles.length > 0) return;
      const frames = events.map((_, index) => runsFromEvents(events.slice(0, index + 1)));
      handles = frames.map((runs, index) => timers.setTimeout(() => {
        options.onRuns(runs);
      }, replayDelay(events, index, duration)));
    },
    stop: () => {
      clearHandles(handles, timers);
      handles = [];
    },
  };
}

function createRotHandles(
  target: number,
  duration: number,
  timers: DemoTimers,
  onTick: (offset: number) => void,
  onComplete: () => void,
): readonly unknown[] {
  return Array.from({ length: target }, (_, index) => {
    const offset = index + 1;
    const delay = duration * offset / target;
    return timers.setTimeout(() => {
      onTick(offset);
      if (offset === target) onComplete();
    }, delay);
  });
}

function runsFromEvents(events: readonly PipelineEvent[]): readonly RunStatus[] {
  return events.reduce<readonly RunStatus[]>((runs, event) => {
    const runId = `${event.spec}:${event.agent}`;
    const current = runs.find((run) => run.runId === runId);
    const next = updateRun(current, event, runId);
    return current === undefined
      ? [...runs, next]
      : runs.map((run) => run.runId === runId ? next : run);
  }, []);
}

function liveRuns(runs: readonly RunStatus[]): readonly RunStatus[] {
  return runs.filter((run) => (
    run.task !== null
    && run.task.trim() !== ''
    && (run.state === 'working' || run.state === 'waiting')
  ));
}

function mostActiveFrame(frames: readonly (readonly RunStatus[])[]): readonly RunStatus[] {
  return frames.reduce<readonly RunStatus[]>((mostActive, frame) => (
    frame.length > mostActive.length ? frame : mostActive
  ), []);
}

function updateRun(current: RunStatus | undefined, event: PipelineEvent, runId: string): RunStatus {
  const tasksDone = (current?.tasksDone ?? 0) + (isTaskDone(event.type) ? 1 : 0);
  const tasksTotal = Math.max(1, current?.tasksTotal ?? 0, tasksDone);
  return {
    runId,
    spec: event.spec,
    agent: event.agent,
    model: event.model,
    state: eventState(event.type),
    task: event.task ?? current?.task ?? null,
    iteration: (current?.iteration ?? 0) + (event.type === 'iteration_start' ? 1 : 0),
    tasksDone,
    tasksTotal,
    startedAt: current?.startedAt ?? event.ts,
    updatedAt: event.ts,
  };
}

function eventState(type: PipelineEvent['type']): RunStatus['state'] {
  if (type === 'blocked' || type === 'stalled' || type === 'timeout' || type === 'fatal'
    || type === 'verify_failed' || type === 'preflight_failed' || type === 'integrity_violation'
    || type === 'scope_violation' || type === 'design_eval_fail' || type === 'design_eval_giveup') return 'blocked';
  if (type === 'waiting_merge' || type === 'human') return 'waiting';
  if (type === 'task_done' || type === 'verified' || type === 'verify_fixed' || type === 'loop_done'
    || type === 'design_eval_pass' || type === 'design_eval_skipped') return 'done';
  return 'working';
}

function isTaskDone(type: PipelineEvent['type']): boolean {
  return type === 'task_done' || type === 'verified' || type === 'verify_fixed';
}

function replayDelay(events: readonly PipelineEvent[], index: number, duration: number): number {
  if (events.length <= 1) return 0;
  const first = eventTime(events[0]!, 0);
  const last = eventTime(events.at(-1)!, events.length - 1);
  const current = eventTime(events[index]!, index);
  const span = last - first;
  return span > 0 ? duration * (current - first) / span : duration * index / (events.length - 1);
}

function eventTime(event: PipelineEvent, fallback: number): number {
  const time = Date.parse(event.ts);
  return Number.isFinite(time) ? time : fallback;
}

function compareEvents(left: PipelineEvent, right: PipelineEvent): number {
  return eventTime(left, 0) - eventTime(right, 0);
}

function parsePipelineEvent(line: string): PipelineEvent | null {
  try {
    const value: unknown = JSON.parse(line);
    return isPipelineEvent(value) ? value : null;
  } catch {
    return null;
  }
}

function isPipelineEvent(value: unknown): value is PipelineEvent {
  if (!isRecord(value)) return false;
  return typeof value.ts === 'string'
    && typeof value.spec === 'string'
    && typeof value.agent === 'string'
    && typeof value.model === 'string'
    && typeof value.type === 'string'
    && EVENT_TYPES.has(value.type as PipelineEvent['type'])
    && (value.task === undefined || typeof value.task === 'string')
    && (value.note === undefined || typeof value.note === 'string');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function boundedInteger(value: number, maximum: number): number {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(0, Math.floor(value))) : 0;
}

function validDuration(value: number): number {
  return Number.isFinite(value) && value >= 0 ? value : ROT_DURATION_MS;
}

function clearHandles(handles: readonly unknown[], timers: DemoTimers): void {
  handles.forEach((handle) => timers.clearTimeout(handle));
}

function browserTimers(): DemoTimers {
  return {
    setTimeout: (callback, delay) => globalThis.setTimeout(callback, delay),
    clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof globalThis.setTimeout>),
  };
}
