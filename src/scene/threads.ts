import type { SceneState, Skin, Stage } from '../contracts';
import type { AgentFrame } from './actorLayer';
import type { Hover } from './interaction';
import type { Point, SceneLayout } from './layout';

const THREAD_WIDTH = 0.55;
const EMPHASIZED_THREAD_WIDTH = 0.9;
const THREAD_ALPHA: Readonly<Record<Stage, number>> = {
  cute: 0.2,
  suspicious: 0.3,
  scary: 0.42,
};
const EMPHASIZED_ALPHA = 0.88;

export interface PossessionThread {
  readonly ghostId: string;
  readonly agentId: string;
  readonly from: Point;
  readonly railY: number;
  readonly to: Point;
  readonly stage: Stage;
  readonly emphasized: boolean;
}

interface ThreadCandidate {
  readonly ghostId: string;
  readonly from: Point;
  readonly stage: Stage;
  readonly emphasized: boolean;
  readonly reach: number;
}

/**
 * Chooses one visible source per possessed agent. The nearest source wins unless
 * selection or hover asks the viewer to trace a specific ghost.
 */
export function possessionThreads(
  layout: SceneLayout,
  frames: readonly AgentFrame[],
  state: SceneState,
  hover: Hover | null,
): readonly PossessionThread[] {
  const props = new Map(layout.props.map((prop) => [prop.ghostId, prop]));
  const stages = new Map(state.hauntings.map((haunting) => [haunting.ghostId, haunting.stage]));
  const hoverGhostId = hover?.target.kind === 'prop' ? hover.target.id : null;
  const preferredIds = [state.selectedGhostId, hoverGhostId].filter((id): id is string => id !== null);
  const railY = Math.max(0, ...layout.props.map((prop) => prop.anchor.y)) + 18;

  return frames.flatMap((frame) => {
    const candidates = state.ghosts.flatMap((ghost): ThreadCandidate[] => {
      const prop = props.get(ghost.id);
      if (prop === undefined || !ghost.possesses.includes(frame.look.agentId)) return [];
      return [{
        ghostId: ghost.id,
        from: prop.anchor,
        stage: stages.get(ghost.id) ?? 'cute',
        emphasized: preferredIds.includes(ghost.id),
        reach: ghost.possesses.length,
      }];
    });
    const chosen = chooseCandidate(candidates, frame.head, preferredIds);
    if (chosen === undefined) return [];
    return [routeThread(chosen, frame.look.agentId, frame.head, railY)];
  });
}

function chooseCandidate(
  candidates: readonly ThreadCandidate[],
  target: Point,
  preferredIds: readonly string[],
): ThreadCandidate | undefined {
  return [...candidates].sort((first, second) => {
    const preferred = preferredRank(first.ghostId, preferredIds) - preferredRank(second.ghostId, preferredIds);
    if (preferred !== 0) return preferred;
    const reach = second.reach - first.reach;
    if (reach !== 0) return reach;
    const distance = squaredDistance(first.from, target) - squaredDistance(second.from, target);
    return distance !== 0 ? distance : first.ghostId.localeCompare(second.ghostId);
  })[0];
}

function preferredRank(ghostId: string, preferredIds: readonly string[]): number {
  const index = preferredIds.indexOf(ghostId);
  return index < 0 ? preferredIds.length : index;
}

function squaredDistance(first: Point, second: Point): number {
  return (first.x - second.x) ** 2 + (first.y - second.y) ** 2;
}

function routeThread(
  candidate: ThreadCandidate,
  agentId: string,
  target: Point,
  railY: number,
): PossessionThread {
  return {
    ghostId: candidate.ghostId,
    agentId,
    from: { ...candidate.from },
    railY,
    to: { ...target },
    stage: candidate.stage,
    emphasized: candidate.emphasized,
  };
}

/** Draws thin routed threads on one shared rail, avoiding diagonal crossings. */
export function drawPossessionThreads(
  ctx: CanvasRenderingContext2D,
  threads: readonly PossessionThread[],
  skin: Skin,
): void {
  if (threads.length === 0) return;
  const baseAlpha = Math.max(...threads.map((thread) => THREAD_ALPHA[thread.stage]));
  drawThreadBatch(ctx, threads, skin, baseAlpha, THREAD_WIDTH);
  const emphasized = threads.filter((thread) => thread.emphasized);
  if (emphasized.length > 0) {
    drawThreadBatch(ctx, emphasized, skin, EMPHASIZED_ALPHA, EMPHASIZED_THREAD_WIDTH);
  }
}

function drawThreadBatch(
  ctx: CanvasRenderingContext2D,
  threads: readonly PossessionThread[],
  skin: Skin,
  alpha: number,
  width: number,
): void {
  ctx.save();
  ctx.strokeStyle = skin.horror.accent;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.setLineDash([1, 3.5]);
  ctx.beginPath();
  threads.forEach((thread) => traceThread(ctx, thread));
  ctx.stroke();
  ctx.restore();
}

function traceThread(ctx: CanvasRenderingContext2D, thread: PossessionThread): void {
  ctx.moveTo(thread.from.x, thread.from.y);
  ctx.bezierCurveTo(
    thread.from.x,
    thread.from.y + 8,
    thread.from.x,
    thread.railY - 4,
    thread.from.x,
    thread.railY,
  );
  ctx.lineTo(thread.to.x, thread.railY);
  ctx.bezierCurveTo(
    thread.to.x,
    thread.railY + 24,
    thread.to.x,
    thread.to.y - 30,
    thread.to.x,
    thread.to.y,
  );
}
