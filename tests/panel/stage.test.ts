import type { Exorcism } from '../../src/contracts';
import type { PanelDerived } from '../../src/panel/derive';
import { renderStage } from '../../src/panel/ui/stage';
import { demoSamples } from '../../src/samples';

const derived: PanelDerived = {
  today: '2026-12-02',
  ghosts: [{
    ghost: {
      id: 'dead-path-1',
      ruleFile: '.kiro/steering/code-style.md',
      kind: 'possessing',
      evidence: [{ code: 'dead-path', message: 'This rule points to a missing file.', excerpt: 'docs/missing.md' }],
      maxStage: 'scary',
      possesses: ['api-dev'],
      since: '2026-10-01',
    },
    haunting: { ghostId: 'dead-path-1', stage: 'scary', daysNeglected: 32, spread: 0.55, final: false },
  }],
  agents: [],
  selectedGhost: null,
  hauntedPercent: 65,
  isFinalStage: false,
  isClear: false,
};

const exorcism: Exorcism = {
  ghostId: 'dead-path-1',
  title: 'Exorcise code style',
  diff: '--- a/.kiro/steering/code-style.md',
  note: 'Review the change.',
  edits: [],
};

function renderStageWith(overrides: Partial<Parameters<typeof renderStage>[0]> = {}): string {
  return renderStage({
    derived,
    isDemo: true,
    samples: demoSamples,
    selectedSampleId: 'haunted-demo',
    rotState: 'idle',
    hintVisible: true,
    exorcism: null,
    exorcisedRuleFile: null,
    ...overrides,
  });
}

describe('web demo stage', () => {
  it('renders the stage identity, extension link, demo marker, and first-click hint', () => {
    const html = renderStageWith();

    expect(html).toContain('STILL KIROWEEN');
    expect(html).toContain('65% haunted · 1 ghost');
    expect(html).toContain('WEB DEMO');
    expect(html).toContain('The real thing is a Kiro IDE extension');
    expect(html).toContain('https://github.com/parkc31/still-kiroween#install-the-extension');
    expect(html).toContain('target="_blank" rel="noopener"');
    expect(html).toContain('Demo data');
    expect(html).toContain('Click a ghost to see why · click again to exorcise');
    expect(html).toContain('data-action="select-sample"');
    expect(html).toContain('data-action="toggle-rot"');
  });

  it('hides the first-click hint after a ghost is selected and shows its reason', () => {
    const html = renderStageWith({
      derived: { ...derived, selectedGhost: derived.ghosts[0]! },
      hintVisible: false,
    });

    expect(html).not.toContain('Click a ghost to see why · click again to exorcise');
    expect(html).toContain("Why it's a ghost: This rule points to a missing file.");
  });

  it('keeps a session-only exorcism notice and its copy fallback visible until dismissed', () => {
    const html = renderStageWith({ exorcism, exorcisedRuleFile: '.kiro/steering/code-style.md' });

    expect(html).toContain('Exorcised code-style.md');
    expect(html).toContain('this session only');
    expect(html).toContain('In Kiro IDE this is a Quick Fix that edits the file.');
    expect(html).toContain('data-action="copy-fix"');
    expect(html).toContain('>Copy fix<');
    expect(html).toContain('data-copy-source');
    expect(html).toContain('data-action="close-stage-notice"');
  });
});
