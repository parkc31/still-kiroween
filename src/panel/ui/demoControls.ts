import type { DemoSample } from '../../samples';
import { escapeHtml } from './escape';

export interface DemoControlsProps {
  samples: readonly DemoSample[];
  selectedSampleId: string | null;
  rotState: 'idle' | 'playing' | 'complete';
}

/** Renders the static-web-only controls for choosing and aging a demo snapshot. */
export function renderDemoControls({
  samples,
  selectedSampleId,
  rotState,
}: DemoControlsProps): string {
  const options = samples.map((sample) => renderSampleOption(sample, selectedSampleId)).join('');
  const rotLabel = rotState === 'idle' ? 'Let it rot' : 'Reset rot';
  const rotDisabled = selectedSampleId === null ? ' disabled' : '';

  return `<section class="panel-section demo-controls" aria-labelledby="demo-controls-heading">
    <h2 id="demo-controls-heading">WEB DEMO</h2>
    <label class="demo-controls__label" for="demo-sample">Sample</label>
    <select id="demo-sample" class="demo-controls__select" data-action="select-sample">
      ${options}
    </select>
    <button type="button" class="demo-controls__rot" data-action="toggle-rot"${rotDisabled}>${rotLabel}</button>
  </section>`;
}

function renderSampleOption(sample: DemoSample, selectedSampleId: string | null): string {
  const selected = sample.id === selectedSampleId ? ' selected' : '';
  return `<option value="${escapeHtml(sample.id)}"${selected}>${escapeHtml(sample.label)}</option>`;
}
