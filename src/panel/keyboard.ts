export type GhostNavigationDirection = 'previous' | 'next';

/** Selects a neighboring ghost id without mutating the rendered list. */
export function nextGhostId(
  ghostIds: readonly string[],
  activeGhostId: string | null,
  direction: GhostNavigationDirection,
): string | null {
  if (ghostIds.length === 0) return null;

  const currentIndex = activeGhostId === null ? -1 : ghostIds.indexOf(activeGhostId);
  if (currentIndex < 0) return direction === 'next' ? ghostIds[0] ?? null : ghostIds.at(-1) ?? null;

  const offset = direction === 'next' ? 1 : -1;
  const nextIndex = (currentIndex + offset + ghostIds.length) % ghostIds.length;
  return ghostIds[nextIndex] ?? null;
}
