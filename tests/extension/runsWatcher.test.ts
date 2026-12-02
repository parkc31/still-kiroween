import { describe, expect, it } from 'vitest';
import {
  createRunsReader,
  parseRunStatus,
  parseRunStatusJson,
  readRunStatuses
} from '../../src/extension/runsWatcher.js';
import type { RunStatus } from '../../src/contracts.js';

function run(overrides: Partial<RunStatus> = {}): RunStatus {
  return {
    runId: 'run-a',
    spec: 'kiro-extension',
    agent: 'extension-dev',
    model: 'GPT-5.6 Luna',
    state: 'working',
    task: '5. runner watcher',
    iteration: 2,
    tasksDone: 4,
    tasksTotal: 9,
    startedAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:05:00Z',
    ...overrides
  };
}

describe('parseRunStatusJson', () => {
  it('parses a valid runner status', () => {
    expect(parseRunStatusJson(JSON.stringify(run()))).toEqual(run());
  });

  it('ignores malformed JSON and incomplete objects', () => {
    expect(parseRunStatusJson('{not json')).toBeNull();
    expect(parseRunStatusJson(JSON.stringify({ runId: 'missing-fields' }))).toBeNull();
  });

  it('rejects unsupported states and invalid counters', () => {
    expect(parseRunStatus({ ...run(), state: 'running' })).toBeNull();
    expect(parseRunStatus({ ...run(), iteration: -1 })).toBeNull();
    expect(parseRunStatus({ ...run(), tasksDone: 1.5 })).toBeNull();
  });

  it('allows a null task when a run is idle', () => {
    expect(parseRunStatus({ ...run(), state: 'idle', task: null })).toEqual({
      ...run(),
      state: 'idle',
      task: null
    });
  });
});

describe('readRunStatuses', () => {
  it('reads JSON files in stable order and skips invalid files', () => {
    const files: Record<string, string> = {
      '/runs/z.json': JSON.stringify(run({ runId: 'z-run' })),
      '/runs/a.json': JSON.stringify(run({ runId: 'a-run' })),
      '/runs/b.json': '{broken',
      '/runs/notes.txt': JSON.stringify(run({ runId: 'not-a-run-file' }))
    };
    const readFile = (path: string): string => files[path] ?? '';

    expect(readRunStatuses('/runs', () => Object.keys(files).map((path) => path.slice(6)), readFile))
      .toEqual([run({ runId: 'a-run' }), run({ runId: 'z-run' })]);
  });

  it('returns no statuses when the directory cannot be read', () => {
    expect(readRunStatuses('/missing', () => {
      throw new Error('directory missing');
    }, () => '')).toEqual([]);
  });

  it('creates a reader that re-reads files on each call', () => {
    let content = JSON.stringify(run({ runId: 'first' }));
    const reader = createRunsReader({
      runsDirectory: '/runs',
      readDirectory: () => ['state.json'],
      readFile: () => content
    });

    expect(reader.read()).toEqual([run({ runId: 'first' })]);
    content = JSON.stringify(run({ runId: 'second' }));
    expect(reader.read()).toEqual([run({ runId: 'second' })]);
  });
});
