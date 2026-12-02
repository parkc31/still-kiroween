import type { Point } from './layout';

export const EXORCISM_DURATION_MS = 800;

export interface ExorcismFx {
  ghostId: string;
  /** Normalized 0..1 cleanup progress. */
  progress: number;
  /** The source and its remaining contamination should no longer be rendered. */
  complete: boolean;
}

/**
 * Resolves a ghost's fixed-duration cleanup state from caller-owned elapsed
 * time. Invalid or negative elapsed values leave the effect at its start.
 */
export function exorcismAt(ghostId: string, elapsedMs: number): ExorcismFx {
  const progress = normalizedProgress(elapsedMs);
  return {
    ghostId,
    progress,
    complete: progress >= 1,
  };
}

/**
 * Keeps contamination nearest the rule prop longest, so the field clears from
 * the outer edge inward. The source disappears only at completion.
 */
export function isExorcismCellVisible(
  cellCenter: Point,
  source: Point,
  radius: number,
  effect: ExorcismFx,
): boolean {
  if (effect.complete || !Number.isFinite(radius) || radius <= 0) {
    return false;
  }

  const normalizedDistance = Math.min(1, Math.hypot(
    cellCenter.x - source.x,
    cellCenter.y - source.y,
  ) / radius);

  return normalizedDistance <= 1 - effect.progress;
}

function normalizedProgress(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return 0;
  }

  return Math.min(1, elapsedMs / EXORCISM_DURATION_MS);
}
