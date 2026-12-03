import type { Exorcism } from '../../contracts';
import type { PanelDerived } from '../derive';
import type { DemoSample } from '../../samples';
import { escapeHtml } from './escape';
import { renderStageGuide } from './stageGuide';

const EXTENSION_URL = 'https://github.com/parkc31/still-kiroween#install-the-extension';
const SELECTION_PROMPT = 'Click a wall prop.';
const QUICK_FIX_NOTE = 'The Kiro IDE extension applies this as a Quick Fix to the real file.';
const INTRODUCTION = "Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting.";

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

/** Renders the judge-facing web demo around the shared office scene. */
export function renderStage(props: StageProps): string {
  return `${renderIntroduction(props.derived, props.isDemo)}${renderControls(props)}${renderStageGuide()}`;
}

function renderIntroduction(derived: PanelDerived, isDemo: boolean): string {
  const ghostCount = derived.ghosts.length;
  const countLabel = `${ghostCount} ${ghostCount === 1 ? 'ghost' : 'ghosts'}`;
  const dataLabel = isDemo ? 'Sample data. ' : '';
  const selection = renderSelection(derived);

  return `<header class="stage-topbar">
    <div class="stage-topbar__heading">
      <h1>Still Kiroween</h1>
      <p class="stage-topbar__introduction">${INTRODUCTION}</p>
    </div>
    <div class="stage-topbar__meta">
      <p class="stage-topbar__summary">${dataLabel}${formatPercent(derived.hauntedPercent)}% haunted, ${countLabel}.</p>
      <p class="stage-topbar__extension">This is a web demo. The original product is a Kiro IDE extension. <a href="${EXTENSION_URL}" target="_blank" rel="noopener">Install the extension</a>.</p>
    </div>
    ${selection}
  </header>`;
}

/** Always renders the one-line slot; long evidence is truncated visually but kept whole in the title and text. */
function renderSelection(derived: PanelDerived): string {
  const evidence = derived.selectedGhost?.ghost.evidence[0];
  if (evidence === undefined) {
    return `<p class="stage-topbar__selection" role="status" data-empty="true"><strong>Selected evidence:</strong> none. ${SELECTION_PROMPT}</p>`;
  }

  const message = escapeHtml(evidence.message);
  return `<p class="stage-topbar__selection" role="status" title="Selected evidence: ${message}"><strong>Selected evidence:</strong> ${message}</p>`;
}

function renderControls(props: StageProps): string {
  const rotLabel = props.rotState === 'idle' ? 'Let it rot' : 'Reset rot';
  const rotDisabled = props.selectedSampleId === null ? ' disabled' : '';

  return `<section class="stage-dock" aria-label="Web demo controls">
    <div class="stage-dock__controls">
      <label class="stage-dock__sample-label" for="stage-demo-sample">Sample repository</label>
      <select id="stage-demo-sample" class="stage-dock__select" data-action="select-sample">
        ${props.samples.map((sample) => renderSampleOption(sample, props.selectedSampleId)).join('')}
      </select>
      <button type="button" class="stage-dock__rot" data-action="toggle-rot"${rotDisabled}>${rotLabel}</button>
    </div>
    ${renderStatusSlot(props)}
  </section>`;
}

/** The hint and the exorcism notice share one slot, so neither can resize the fixed-height stage. */
function renderStatusSlot(props: StageProps): string {
  const notice = renderNotice(props.exorcism, props.exorcisedRuleFile);
  if (notice !== '') return `<div class="stage-dock__status stage-dock__status--notice">${notice}</div>`;
  if (!props.hintVisible) return '<div class="stage-dock__status"></div>';
  return `<div class="stage-dock__status">
    <p class="stage-dock__hint">Choose a wall prop once to inspect it, then again to exorcise it.</p>
  </div>`;
}

function renderSampleOption(sample: DemoSample, selectedSampleId: string | null): string {
  const selected = sample.id === selectedSampleId ? ' selected' : '';
  return `<option value="${escapeHtml(sample.id)}"${selected}>${escapeHtml(sample.label)}</option>`;
}

function renderNotice(exorcism: Exorcism | null, ruleFile: string | null): string {
  if (exorcism === null || ruleFile === null) return '';

  const copyDisabled = exorcism.diff.length === 0 ? ' disabled' : '';
  const title = `Exorcised ${escapeHtml(fileName(ruleFile))} in this session.`;
  return `<aside class="stage-notice" aria-live="polite">
    <p class="stage-notice__title" title="${title}"><strong>${title}</strong></p>
    <p class="stage-notice__note" title="${QUICK_FIX_NOTE}">${QUICK_FIX_NOTE}</p>
    <textarea class="visually-hidden" data-copy-source aria-label="Fix to copy" readonly>${escapeHtml(exorcism.diff)}</textarea>
    <button type="button" class="stage-notice__copy-fix" data-action="copy-fix"${copyDisabled}>Copy fix</button>
    <button type="button" class="stage-notice__close" data-action="close-stage-notice">Dismiss</button>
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
