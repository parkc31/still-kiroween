import type { Exorcism } from '../../contracts';
import type { DerivedGhost } from '../derive';
import { escapeHtml } from './escape';

export interface ExorcismDetailProps {
  selectedGhost: DerivedGhost | null;
  exorcism: Exorcism | null;
  canUndo: boolean;
}

/** Renders reviewable, session-only repair controls for the selected ghost. */
export function renderExorcismDetail({
  selectedGhost,
  exorcism,
  canUndo,
}: ExorcismDetailProps): string {
  if (selectedGhost === null && exorcism === null && !canUndo) return '';

  return `<section class="panel-section exorcism-detail" aria-labelledby="exorcism-heading">
    <h2 id="exorcism-heading">EXORCISM</h2>
    ${selectedGhost === null ? '' : renderSelectedGhost(selectedGhost)}
    ${exorcism === null ? '' : renderFix(exorcism)}
    ${canUndo ? renderUndoAction() : ''}
  </section>`;
}

function renderSelectedGhost({ ghost }: DerivedGhost): string {
  const evidence = ghost.evidence.map(renderEvidence).join('');

  return `<div class="exorcism-detail__evidence">
    <h3>Why it's a ghost</h3>
    <p class="exorcism-detail__rule">${escapeHtml(ghost.ruleFile)}</p>
    <ul class="exorcism-detail__evidence-list">${evidence}</ul>
    <button type="button" class="exorcism-detail__action" data-action="exorcise" data-ghost-id="${escapeHtml(ghost.id)}">Exorcise</button>
  </div>`;
}

function renderEvidence(evidence: DerivedGhost['ghost']['evidence'][number]): string {
  const line = formatLine(evidence.line);

  return `<li class="exorcism-detail__evidence-item" data-evidence-code="${escapeHtml(evidence.code)}">
    <p>${escapeHtml(evidence.message)}${line}</p>
    <pre><code>${escapeHtml(evidence.excerpt)}</code></pre>
  </li>`;
}

function formatLine(line: number | undefined): string {
  if (line === undefined || !Number.isInteger(line) || line < 1) return '';
  return ` <span class="exorcism-detail__line">Line ${line}</span>`;
}

function renderFix(exorcism: Exorcism): string {
  const copyDisabled = exorcism.diff.length === 0 ? ' disabled' : '';

  return `<div class="exorcism-detail__fix" aria-live="polite">
    <h3>${escapeHtml(exorcism.title)}</h3>
    <pre class="exorcism-detail__diff"><code>${escapeHtml(exorcism.diff)}</code></pre>
    <p>${escapeHtml(exorcism.note)}</p>
    <textarea class="exorcism-detail__copy-source visually-hidden" data-copy-source aria-label="Fix to copy" readonly>${escapeHtml(exorcism.diff)}</textarea>
    <button type="button" class="exorcism-detail__action" data-action="copy-fix"${copyDisabled}>Copy fix</button>
  </div>`;
}

function renderUndoAction(): string {
  return '<button type="button" class="exorcism-detail__action" data-action="undo">Undo</button>';
}
