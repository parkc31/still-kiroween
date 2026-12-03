import { hauntChromeRatio, hauntRatio } from './derive';

/** Applies the derived haunting intensity to shared chrome tokens. */
export function applyChrome(hauntedPercent: number): void {
  const haunt = hauntRatio(hauntedPercent);
  document.body.style.setProperty('--haunt', `${haunt}`);
  document.body.style.setProperty('--haunt-chrome', `${hauntChromeRatio(hauntedPercent)}`);
  document.body.dataset.hauntedChrome = haunt >= 0.4 ? 'true' : 'false';
}

export function declaredPanelView(): string | undefined {
  return document.documentElement.dataset.view ?? document.body.dataset.view;
}

export function getReducedMotionQuery(): MediaQueryList | null {
  return typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');
}

export function exposeMountedPanel(mounted: object): void {
  Object.defineProperty(window, '__stillKiroween', { configurable: true, value: mounted });
}

export function removeMountedPanel(mounted: object): void {
  const inspectedWindow = window as Window & { __stillKiroween?: object };
  if (inspectedWindow.__stillKiroween === mounted) delete inspectedWindow.__stillKiroween;
}

export function activeGhostId(): string | null {
  const activeElement = document.activeElement;
  return activeElement instanceof HTMLElement ? activeElement.dataset.ghostId ?? null : null;
}

export function focusGhost(root: HTMLElement, ghostId: string | null): void {
  if (ghostId === null) return;
  const buttons = [...root.querySelectorAll<HTMLElement>('[data-ghost-id]')];
  buttons.find((button) => button.dataset.ghostId === ghostId)?.focus();
}

/** Copies through the modern API, with a webview-compatible textarea fallback. */
export async function copyText(root: HTMLElement, text: string): Promise<boolean> {
  try {
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Webviews can reject Clipboard permission, so retain the local fallback.
  }

  const textarea = root.querySelector<HTMLTextAreaElement>('[data-copy-source]');
  if (textarea === null) return false;
  textarea.focus();
  textarea.select();
  return document.execCommand('copy');
}
