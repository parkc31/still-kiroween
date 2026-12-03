import { describe, expect, it } from 'vitest';
import type { Ghost, RunStatus } from '../../src/contracts.js';
import { buildHoverMarkdown } from '../../src/extension/hover.js';

const baseGhost: Ghost = {
  id: 'dead-style',
  ruleFile: '.kiro/steering/style.md',
  kind: 'possessing',
  evidence: [{
    code: 'dead-path',
    message: 'The referenced file does not exist.',
    line: 4,
    excerpt: 'Use `src/missing.ts` for API rules.'
  }],
  maxStage: 'scary',
  possesses: ['api-dev'],
  since: '2026-11-20'
};

const workingRun: RunStatus = {
  runId: 'run-api',
  spec: 'ghost-scanner',
  agent: 'api-dev',
  model: 'GPT-5.6 Luna',
  state: 'working',
  task: '3.1',
  iteration: 2,
  tasksDone: 2,
  tasksTotal: 4,
  startedAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:01:00Z'
};

describe('buildHoverMarkdown', () => {
  it('shows evidence, possessed agent, running model, neglect days, and action', () => {
    const markdown = buildHoverMarkdown(baseGhost, [workingRun], '2026-12-01');

    expect(markdown).toContain('### Why it\'s a ghost');
    expect(markdown).toContain('dead-path');
    expect(markdown).toContain('The referenced file does not exist.');
    expect(markdown).toContain('### Possesses');
    expect(markdown).toContain('api-dev (Luna)');
    expect(markdown).not.toContain('GPT-5.6');
    expect(markdown).toContain('### Neglected\n11 days');
    expect(markdown).toContain('### What it does');
  });

  it('does not show a model for an agent whose loop is not working', () => {
    const stoppedRun = { ...workingRun, state: 'done' as const };
    const markdown = buildHoverMarkdown(baseGhost, [stoppedRun], '2026-12-01');

    expect(markdown).toContain('- api-dev\n');
    expect(markdown).not.toContain('Luna');
  });

  it('clamps future modification dates and handles unpossessed ghosts', () => {
    const wanderingGhost: Ghost = {
      ...baseGhost,
      kind: 'wandering',
      possesses: [],
      since: '2026-12-10'
    };

    const markdown = buildHoverMarkdown(wanderingGhost, [], '2026-12-01');

    expect(markdown).toContain('No agent directly affected.');
    expect(markdown).toContain('### Neglected\n0 days');
  });

  it('escapes markdown control characters from rule evidence', () => {
    const markdown = buildHoverMarkdown({
      ...baseGhost,
      evidence: [{
        code: 'dead-path',
        line: 4,
        message: 'Use *old* [path].',
        excerpt: '`unsafe`'
      }]
    }, [], '2026-12-01');

    expect(markdown).toContain('Use \\*old\\* \\[path\\].');
    expect(markdown).toContain('\\`unsafe\\`');
  });
});
