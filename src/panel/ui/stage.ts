import type { Exorcism } from '../../contracts';
import type { PanelDerived } from '../derive';
import type { DemoSample } from '../../samples';
import { escapeHtml } from './escape';

const EXTENSION_URL = 'https://github.com/parkc31/still-kiroween#install-the-extension';

export interface StageProps {
  derived: PanelDerived;
  isDemo: boolean;
  samples: readonly DemoSample[];
  selectedSampleId: string | null;
  rotState: 'idle' | 'playing' | 'complete';
  hintVisible: boolean;
  exorcism: Exorcism | null;
  exorcisedRuleFile: string | null;
}

/** Renders the web demo's in-scene controls without duplicating the extension sidebar. */
export function renderStage({
  derived,
  isDemo,
  samples,
  selectedSampleId,
  rotState,
  hintVisible,
  exorcism,
  exorcisedRuleFile,
}: StageProps): string {
  return `${renderTopBar(derived, isDemo)}${renderDock(samples, selectedSampleId, rotState, hintVisible)}${renderNotice(exorcism, exorcisedRuleFile)}`;
}

function renderTopBar(derived: PanelDerived, isDemo: boolean): string {
  const ghostCount = derived.ghosts.length;
  const countLabel = `${ghostCount} ${ghostCount === 1 ? 'ghost' : 'ghosts'}`;
  const demoData = isDemo ? '<span class="demo-badge stage-demo-data">Demo data</span>' : '';
  const selection = derived.selectedGhost === null ? '' : renderSelection(derived);

  return `<header class="stage-topbar">
    <div class="stage-topbar__identity">
      <span class="stage-topbar__title">STILL KIROWEEN</span>
      <span class="stage-topbar__summary">${formatPercent(derived.hauntedPercent)}% haunted · ${countLabel}</span>
      ${demoData}
    </div>
    <div class="stage-topbar__extension">
      <span class="stage-topbar__tag">WEB DEMO</span>
      <span class="stage-topbar__copy">The real thing is a Kiro IDE extension</span>
      <a href="${EXTENSION_URL}" target="_blank" rel="noopener" class="stage-topbar__link">Get the extension</a>
    </div>
    ${selection}
  </header>`;
}

function renderSelection(derived: PanelDerived): string {
  const evidence = derived.selectedGhost?.ghost.evidence[0];
  if (evidence === undefined) return '';

  return `<p class="stage-topbar__selection" role="status">Why it's a ghost: ${escapeHtml(evidence.message)}</p>`;
}

function renderDock(
  samples: readonly DemoSample[],
  selectedSampleId: string | null,
  rotState: StageProps['rotState'],
  hintVisible: boolean,
): string {
  const rotLabel = rotState === 'idle' ? 'Let it rot' : 'Reset rot';
  const rotDisabled = selectedSampleId === null ? ' disabled' : '';
  const hint = hintVisible
    ? '<p class="stage-dock__hint">Click a ghost to see why · click again to exorcise</p>'
    : '';

  return `<section class="stage-dock" aria-label="Web demo controls">
    ${hint}
    <div class="stage-dock__controls">
      <div class="stage-dock__samples" role="group" aria-label="Choose demo sample">
        ${samples.map((sample) => renderSampleButton(sample, selectedSampleId)).join('')}
      </div>
      <button type="button" class="stage-dock__rot" data-action="toggle-rot"${rotDisabled}>${rotLabel}</button>
    </div>
  </section>`;
}

function renderSampleButton(sample: DemoSample, selectedSampleId: string | null): string {
  const isSelected = sample.id === selectedSampleId;
  return `<button type="button" class="stage-dock__sample" data-action="select-sample" data-sample-id="${escapeHtml(sample.id)}" aria-pressed="${isSelected}">${escapeHtml(sample.label)}</button>`;
}

function renderNotice(exorcism: Exorcism | null, ruleFile: string | null): string {
  if (exorcism === null || ruleFile === null) return '';

  const copyDisabled = exorcism.diff.length === 0 ? ' disabled' : '';
  return `<aside class="stage-notice" aria-live="polite">
    <div class="stage-notice__copy">
      <p><strong>Exorcised ${escapeHtml(fileName(ruleFile))}</strong> · this session only</p>
      <p>In Kiro IDE this is a Quick Fix that edits the file.</p>
    </div>
    <textarea class="visually-hidden" data-copy-source aria-label="Fix to copy" readonly>${escapeHtml(exorcism.diff)}</textarea>
    <button type="button" class="stage-notice__copy-fix" data-action="copy-fix"${copyDisabled}>Copy fix</button>
    <button type="button" class="stage-notice__close" data-action="close-stage-notice" aria-label="Close exorcism notice">×</button>
  </aside>`;
}

function fileName(path: string): string {
  const segments = path.split('/');
  return segments.at(-1) || path;
}

function formatPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.min(100, Math.max(0, value)));
}
