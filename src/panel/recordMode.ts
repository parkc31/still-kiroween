import { parseDemoUrlParams } from './urlParams';
import './recordMode.css';

/**
 * Demo-video recording mode (`?record=1`): hides the page chrome so the scene fills the window.
 * Returns whether the mode was turned on. Rendering and scan results are unchanged.
 */
export function applyRecordMode(search: string, documentElement: HTMLElement): boolean {
  const enabled = parseDemoUrlParams(search).record === true;
  if (enabled) documentElement.dataset.record = 'true';
  return enabled;
}
