import type { Exorcism } from '../../src/contracts';
import type { DerivedGhost } from '../../src/panel/derive';
import { renderExorcismDetail } from '../../src/panel/ui/detail';

const selectedGhost: DerivedGhost = {
  ghost: {
    id: 'dead-path-1',
    ruleFile: '.kiro/steering/code-style.md',
    kind: 'possessing',
    evidence: [{
      code: 'dead-path',
      message: 'This steering rule points to a missing file.',
      line: 12,
      excerpt: 'Follow `docs/missing-style.md`.',
    }],
    maxStage: 'scary',
    possesses: ['api-dev'],
    since: '2026-10-01',
  },
  haunting: {
    ghostId: 'dead-path-1',
    stage: 'scary',
    daysNeglected: 32,
    spread: 0.55,
    final: false,
  },
};

const exorcism: Exorcism = {
  ghostId: 'dead-path-1',
  title: 'Exorcise .kiro/steering/code-style.md',
  diff: '--- a/.kiro/steering/code-style.md\n+++ b/.kiro/steering/code-style.md\n@@\n- Follow missing rule.',
  note: 'Review the suggested change before applying it.',
  edits: [],
};

describe('exorcism detail renderer', () => {
  it('renders the selected ghost evidence and session-only exorcise action', () => {
    const html = renderExorcismDetail({ selectedGhost, exorcism: null, canUndo: false });

    expect(html).toContain('Why it\'s a ghost');
    expect(html).toContain('This steering rule points to a missing file.');
    expect(html).toContain('Follow `docs/missing-style.md`.');
    expect(html).toContain('Line 12');
    expect(html).toContain('data-action="exorcise"');
    expect(html).toContain('data-ghost-id="dead-path-1"');
    expect(html).toContain('>Exorcise<');
    expect(html).not.toContain('>Copy fix<');
  });

  it('renders a reviewable diff, copy fallback, and undo action after exorcism', () => {
    const html = renderExorcismDetail({ selectedGhost: null, exorcism, canUndo: true });

    expect(html).toContain('Exorcise .kiro/steering/code-style.md');
    expect(html).toContain('--- a/.kiro/steering/code-style.md');
    expect(html).toContain('Review the suggested change before applying it.');
    expect(html).toContain('data-action="copy-fix"');
    expect(html).toContain('>Copy fix<');
    expect(html).toContain('<textarea');
    expect(html).toContain('data-action="undo"');
    expect(html).toContain('>Undo<');
  });

  it('escapes untrusted detail content before rendering it into HTML', () => {
    const unsafeFix: Exorcism = {
      ...exorcism,
      title: '<img src=x onerror=alert(1)>',
      diff: '<script>alert(1)</script>',
      note: '<b>unsafe</b>',
    };
    const unsafeGhost: DerivedGhost = {
      ...selectedGhost,
      ghost: {
        ...selectedGhost.ghost,
        id: 'ghost\" onclick="alert(1)',
        evidence: [{
          ...selectedGhost.ghost.evidence[0]!,
          message: '<script>alert(1)</script>',
          excerpt: '<img src=x onerror=alert(1)>',
        }],
      },
    };

    const html = renderExorcismDetail({ selectedGhost: unsafeGhost, exorcism: unsafeFix, canUndo: false });

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('data-ghost-id="ghost&quot; onclick=&quot;alert(1)"');
  });

  it('returns an unobtrusive empty state when there is no selected ghost or fix', () => {
    expect(renderExorcismDetail({ selectedGhost: null, exorcism: null, canUndo: false })).toBe('');
  });
});
