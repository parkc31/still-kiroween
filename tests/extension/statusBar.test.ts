import { describe, expect, it } from 'vitest';
import type { Ghost, Haunting, RunStatus } from '../../src/contracts.js';
import { buildStatusBarState, formatStatusBar } from '../../src/extension/statusBar.js';

const ghost: Ghost = {
  id: 'ghost',
  ruleFile: '.kiro/steering/rules.md',
  kind: 'possessing',
  evidence: [],
  maxStage: 'scary',
  possesses: [],
  since: '2026-11-20'
};

function run(agent: string, state: RunStatus['state']): RunStatus {
  return {
    runId: `${agent}-${state}`,
    spec: 'kiro-extension',
    agent,
    model: 'GPT-5.6 Luna',
    state,
    task: null,
    iteration: 1,
    tasksDone: 0,
    tasksTotal: 1,
    startedAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z'
  };
}

const finalHaunting: Haunting = {
  ghostId: 'ghost',
  stage: 'scary',
  daysNeglected: 60,
  spread: 1,
  final: true
};

describe('buildStatusBarState', () => {
  it('formats ghost, working agent, and denied command counts', () => {
    const state = buildStatusBarState({
      ghosts: [ghost],
      runs: [run('api-dev', 'working'), run('tester', 'working'), run('idle', 'idle')],
      denied: 17
    });

    expect(state).toEqual({
      text: '👻 1 ghosts · 2 agents working · 17 denied',
      warning: false
    });
  });

  it('counts an agent once when duplicate working runs reference it', () => {
    const state = buildStatusBarState({
      ghosts: [ghost],
      runs: [run('api-dev', 'working'), run('api-dev', 'working')]
    });

    expect(state.text).toContain('1 agents working');
  });

  it('marks the status bar for a final haunting', () => {
    const state = buildStatusBarState({
      ghosts: [ghost],
      runs: [],
      hauntings: [finalHaunting]
    });

    expect(state.warning).toBe(true);
  });

  it('normalizes missing and invalid denied counts', () => {
    expect(formatStatusBar([], [], -4).text).toContain('0 denied');
    expect(formatStatusBar([], [], Number.NaN).text).toContain('0 denied');
  });
});
