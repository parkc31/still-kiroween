import type { DerivedAgent, DerivedGhost, PanelDerived } from '../../src/panel/derive';
import { renderGhosts } from '../../src/panel/ui/ghosts';
import { renderPanelLayout } from '../../src/panel/ui/layout';
import { renderPipeline } from '../../src/panel/ui/pipeline';
import { renderDemoControls } from '../../src/panel/ui/demoControls';
import { demoSamples } from '../../src/samples';

const ghosts: readonly DerivedGhost[] = [{
  ghost: {
    id: 'dead-path-1',
    ruleFile: '.kiro/steering/code-style.md',
    kind: 'possessing',
    evidence: [],
    maxStage: 'scary',
    possesses: ['kiro', 'api-dev'],
    since: '2026-10-01',
  },
  haunting: {
    ghostId: 'dead-path-1',
    stage: 'scary',
    daysNeglected: 32,
    spread: 0.55,
    final: false,
  },
}];

const agents: readonly DerivedAgent[] = [{
  agent: { id: 'api-dev', displayName: 'API Dev', resources: [], isDefault: false },
  run: {
    runId: 'run-1',
    spec: 'haunted-panel',
    agent: 'api-dev',
    model: 'GPT-5.6 Sol',
    state: 'working',
    task: '3. UI render functions',
    iteration: 2,
    tasksDone: 1,
    tasksTotal: 4,
    startedAt: '2026-12-02T00:00:00Z',
    updatedAt: '2026-12-02T00:01:00Z',
  },
  notDirectlyAffected: true,
}];

const derived: PanelDerived = {
  today: '2026-12-02',
  ghosts,
  agents,
  selectedGhost: ghosts[0]!,
  hauntedPercent: 55,
  isFinalStage: true,
  isClear: false,
};

describe('panel UI render functions', () => {
  it('renders the panel hierarchy with the haunted percentage, demo marker, and scene canvas', () => {
    const html = renderPanelLayout({ derived, isDemo: true });

    expect(html).toContain('STILL KIROWEEN · 55% haunted');
    expect(html).toContain('Demo');
    expect(html).toContain('The whole office is rotting');
    expect(html).toContain('<canvas id="still-kiroween-scene"');
    expect(html).toContain('PIPELINE');
    expect(html).toContain('GHOSTS');
  });

  it('renders a scene-only layout with a single accessible summary and hidden evidence', () => {
    const sceneGhost: DerivedGhost = {
      ...ghosts[0]!,
      ghost: {
        ...ghosts[0]!.ghost,
        evidence: [{ code: 'dead-path', message: 'Missing rule target.', excerpt: 'docs/missing.md' }],
      },
    };
    const html = renderPanelLayout({
      derived: { ...derived, ghosts: [sceneGhost], selectedGhost: sceneGhost },
      isDemo: true,
      view: 'scene',
    });

    expect(html).toContain('55% haunted · 1 ghost');
    expect(html).toContain('<canvas id="still-kiroween-scene"');
    expect(html).toContain('class="scene-frame__canvas-area"');
    expect(html).not.toContain('scene-frame__summary');
    expect(html).toContain('class="visually-hidden" aria-label="Haunted office details"');
    expect(html).toContain('dead-path: Missing rule target. Evidence: docs/missing.md');
    expect(html).not.toContain('STILL KIROWEEN');
    expect(html).not.toContain('PIPELINE');
    expect(html).not.toContain('GHOSTS');
  });

  it('renders pipeline model, progress, state, and final-stage unaffected text', () => {
    const html = renderPipeline(agents);

    expect(html).toContain('API Dev');
    expect(html).toContain('Sol');
    expect(html).not.toContain('GPT-5.6');
    expect(html).toContain('1/4');
    expect(html).toContain('Working');
    expect(html).toContain('Not directly affected');
    expect(html).toContain('<progress value="1" max="4"');
  });

  it('folds a real workspace with only idle zero-progress agents into one expandable summary', () => {
    const idleAgents: readonly DerivedAgent[] = [
      { ...agents[0]!, run: null, notDirectlyAffected: false },
      {
        ...agents[0]!,
        agent: { ...agents[0]!.agent, id: 'reviewer', displayName: 'Reviewer' },
        run: {
          ...agents[0]!.run!,
          state: 'idle',
          tasksDone: 0,
          tasksTotal: 0,
          task: null,
        },
        notDirectlyAffected: false,
      },
    ];

    const html = renderPipeline(idleAgents, { collapseIdle: true });

    expect(html).toContain('<details class="pipeline__idle">');
    expect(html).toContain('No agents running');
    expect(html).toContain('Show 2 idle agents');
    expect(html).toContain('API Dev');
    expect(html).toContain('Reviewer');
  });

  it('keeps demo and active pipelines expanded', () => {
    const idleAgents: readonly DerivedAgent[] = [{ ...agents[0]!, run: null, notDirectlyAffected: false }];
    const workspace = renderPanelLayout({
      derived: { ...derived, agents: idleAgents },
      isDemo: false,
    });
    const demo = renderPanelLayout({
      derived: { ...derived, agents: idleAgents },
      isDemo: true,
    });

    expect(workspace).toContain('No agents running');
    expect(demo).not.toContain('No agents running');
    expect(renderPipeline(agents, { collapseIdle: true })).not.toContain('No agents running');
  });

  it('renders selectable ghost rows with stage labels, possessions, and a clear state', () => {
    const rows = renderGhosts(ghosts, 'dead-path-1', false);
    const clear = renderGhosts([], null, true);

    expect(rows).toContain('data-ghost-id="dead-path-1"');
    expect(rows).toContain('.kiro/steering/code-style.md → Kiro, API Dev');
    expect(rows).toContain('Scary');
    expect(rows).toContain('aria-pressed="true"');
    expect(clear).toContain('All clear. Merry Christmas.');
  });

  it('renders demo selection and rot controls with the current sample selected', () => {
    const html = renderDemoControls({
      samples: demoSamples,
      selectedSampleId: 'haunted-demo',
      rotState: 'idle',
    });

    expect(html).toContain('WEB DEMO');
    expect(html).toContain('data-action="select-sample"');
    expect(html).toContain('value="haunted-demo" selected');
    expect(html).toContain('data-action="toggle-rot"');
    expect(html).toContain('>Let it rot<');
  });

  it('escapes untrusted runtime values before placing them in HTML', () => {
    const unsafeAgents: readonly DerivedAgent[] = [{
      ...agents[0]!,
      agent: { ...agents[0]!.agent, displayName: '<img src=x onerror=alert(1)>' },
      run: { ...agents[0]!.run!, model: '<script>alert(1)</script>' },
    }];

    const html = renderPipeline(unsafeAgents);

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});
