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
  it('renders the product context, usage guide, legend, and stage controls', () => {
    const html = renderStageWith();

    expect(html).toContain('<h1>Still Kiroween</h1>');
    expect(html).toContain("Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting.");
    expect(html).toContain('Sample data. 65% haunted, 1 ghost.');
    expect(html).toContain('This is a web demo. The original product is a Kiro IDE extension.');
    expect(html).toContain('https://github.com/parkc31/still-kiroween#install-the-extension');
    expect(html).toContain('target="_blank" rel="noopener"');
    expect(html).toContain('How to use');
    expect(html).toContain('What the ghosts mean');
    expect(html).toContain('<code>dead-path</code>');
    expect(html).toContain('<code>legacy-hook</code>');
    expect(html).toContain('<code>legacy-agent</code>');
    expect(html).toContain('<code>zero-match</code>');
    expect(html).toContain('<code>broken-hook</code>');
    expect(html).toContain('Scrolls are steering rules, clocks are hooks, and boards are agent profiles.');
    expect(html).toContain('Choose a wall prop once to inspect it, then again to exorcise it.');
    expect(html).toContain('data-action="select-sample"');
    expect(html).toContain('data-action="toggle-rot"');
  });

  it('hides the first-click hint after a ghost is selected and shows its reason', () => {
    const html = renderStageWith({
      derived: { ...derived, selectedGhost: derived.ghosts[0]! },
      hintVisible: false,
    });

    expect(html).not.toContain('Choose a wall prop once to inspect it, then again to exorcise it.');
    expect(html).toContain('Selected evidence:</strong> This rule points to a missing file.');
    expect(html).toContain('title="Selected evidence: This rule points to a missing file."');
    expect(html).not.toContain('data-empty="true"');
  });

  it('reserves the one-line selection slot before anything is selected', () => {
    const html = renderStageWith();

    expect(html).toContain('<p class="stage-topbar__selection" role="status" data-empty="true">');
    expect(html).toContain('Selected evidence:</strong> none. Click a wall prop.');
  });

  it('escapes long evidence in both the visible text and the title', () => {
    const message = `Points to <missing> & "quoted" ${'x'.repeat(240)}`;
    const ghost = derived.ghosts[0]!;
    const selectedGhost = {
      ...ghost,
      ghost: { ...ghost.ghost, evidence: [{ ...ghost.ghost.evidence[0]!, message }] },
    };
    const html = renderStageWith({ derived: { ...derived, selectedGhost } });
    const escaped = `Points to &lt;missing&gt; &amp; &quot;quoted&quot; ${'x'.repeat(240)}`;

    expect(html).toContain(`title="Selected evidence: ${escaped}"`);
    expect(html).toContain(`</strong> ${escaped}</p>`);
  });

  it('keeps a session-only exorcism notice and its copy fallback visible until dismissed', () => {
    const html = renderStageWith({ exorcism, exorcisedRuleFile: '.kiro/steering/code-style.md' });

    expect(html).toContain('Exorcised code-style.md in this session.');
    expect(html).toContain('The Kiro IDE extension applies this as a Quick Fix to the real file.');
    expect(html).toContain('data-action="copy-fix"');
    expect(html).toContain('>Copy fix<');
    expect(html).toContain('data-copy-source');
    expect(html).toContain('data-action="close-stage-notice"');
  });

  it('renders the notice in the reserved status slot instead of the hint', () => {
    const html = renderStageWith({ exorcism, exorcisedRuleFile: '.kiro/steering/code-style.md' });

    expect(html).toContain('<div class="stage-dock__status stage-dock__status--notice"><aside class="stage-notice"');
    expect(html).not.toContain('Choose a wall prop once to inspect it, then again to exorcise it.');
    expect(html.match(/class="stage-dock__status/g)).toHaveLength(1);
  });

  it('keeps an empty status slot when neither the hint nor a notice is shown', () => {
    const html = renderStageWith({ hintVisible: false });

    expect(html).toContain('<div class="stage-dock__status"></div>');
    expect(html).not.toContain('stage-notice');
  });
});
