import type { Ghost } from '../contracts';

/** Restarts the one-shot highlight animation on an element. */
function flash(element: HTMLElement): void {
  element.classList.remove('is-linked');
  void element.offsetWidth;
  element.classList.add('is-linked');
  element.addEventListener('animationend', () => element.classList.remove('is-linked'), { once: true });
}

/** Flashes the clicked agent's row and every ghost row that possesses it. */
export function highlightAgent(root: ParentNode, ghosts: readonly Ghost[], agentId: string): void {
  const linked = new Set(ghosts.filter((ghost) => ghost.possesses.includes(agentId)).map((ghost) => ghost.id));
  root.querySelectorAll<HTMLElement>('.ghost-row__button[data-ghost-id]').forEach((button) => {
    if (linked.has(button.dataset.ghostId ?? '')) flash(button);
  });
  root.querySelectorAll<HTMLElement>('.agent-row[data-agent-id]').forEach((row) => {
    if (row.dataset.agentId === agentId) flash(row);
  });
}
