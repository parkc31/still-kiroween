import type { EvidenceCode, Ghost, SceneState, Skin } from '../contracts';
import type { AgentFrame } from './actorLayer';
import { selectedGhostLines } from './interaction';
import type { Point, PropPlacement, Rect, SceneLayout } from './layout';

const GHOST_LABELS: Readonly<Record<EvidenceCode, string>> = {
  'dead-path': 'DEAD PATH',
  'legacy-hook': 'LEGACY HOOK',
  'legacy-agent': 'LEGACY AGENT',
  'zero-match': 'ZERO MATCH',
  'broken-hook': 'BROKEN HOOK',
};
const FALLBACK_LABELS = {
  possessing: 'DEAD PATH',
  zombie: 'LEGACY AGENT',
  wandering: 'ZERO MATCH',
} as const;
const LABEL_CHARACTER_WIDTH = 4.2;
const LABEL_HEIGHT = 10;
const LABEL_GAP = 2;
const LABEL_MARGIN = 3;
const BUBBLE_WIDTH = 250;
const BUBBLE_HEIGHT = 58;
const BUBBLE_MARGIN = 4;
const BUBBLE_GAP = 16;
const BUBBLE_TEXT = '#ece4d6';
const BUBBLE_ACTION = '#f1c56d';
const STATUS_SIZE = 11;

export type AgentStatus = 'working' | 'possessed' | 'unaffected';

export interface GhostLabelLayout {
  readonly ghostId: string;
  readonly text: string;
  readonly bounds: Rect;
}

export interface SelectedGhostBubble {
  readonly ghostId: string;
  readonly anchor: Point;
  readonly bounds: Rect;
  readonly pointsRight: boolean;
  readonly lines: readonly [string, string, string, 'Click again to exorcise'];
}

export function ghostLabelText(ghost: Ghost): string {
  const code = ghost.evidence[0]?.code;
  return code === undefined ? FALLBACK_LABELS[ghost.kind] : GHOST_LABELS[code];
}

/** Places labels above props, lifting later labels when their text boxes overlap. */
export function ghostLabelLayouts(
  props: readonly PropPlacement[],
  ghosts: readonly Ghost[],
): readonly GhostLabelLayout[] {
  const ghostsById = new Map(ghosts.map((ghost) => [ghost.id, ghost]));
  return props.reduce<GhostLabelLayout[]>((placed, prop) => {
    const ghost = ghostsById.get(prop.ghostId);
    if (ghost === undefined) return placed;
    const text = ghostLabelText(ghost);
    const width = text.length * LABEL_CHARACTER_WIDTH + LABEL_MARGIN * 2;
    const initial = {
      x: prop.anchor.x - width / 2,
      y: prop.bounds.y - LABEL_HEIGHT - LABEL_GAP,
      width,
      height: LABEL_HEIGHT,
    };
    const bounds = liftAboveOverlaps(initial, placed.map((label) => label.bounds));
    return [...placed, { ghostId: ghost.id, text, bounds }];
  }, []);
}

function liftAboveOverlaps(initial: Rect, occupied: readonly Rect[]): Rect {
  let y = initial.y;
  while (occupied.some((bounds) => rectanglesOverlap({ ...initial, y }, bounds))) {
    y -= LABEL_HEIGHT + LABEL_GAP;
  }
  return { ...initial, y: Math.max(1, y) };
}

function rectanglesOverlap(first: Rect, second: Rect): boolean {
  return first.x < second.x + second.width
    && first.x + first.width > second.x
    && first.y < second.y + second.height
    && first.y + first.height > second.y;
}

export function agentStatus(agentId: string, state: SceneState): AgentStatus {
  if (state.ghosts.some((ghost) => ghost.possesses.includes(agentId))) return 'possessed';
  const run = state.runtimes.find((runtime) => runtime.agentId === agentId)?.run;
  return run?.state === 'working' ? 'working' : 'unaffected';
}

export function selectedGhostBubble(
  layout: SceneLayout,
  state: SceneState,
  width = 480,
  height = 300,
): SelectedGhostBubble | null {
  const ghostId = state.selectedGhostId;
  if (ghostId === null) return null;
  const ghost = state.ghosts.find((candidate) => candidate.id === ghostId);
  const prop = layout.props.find((candidate) => candidate.ghostId === ghostId);
  if (ghost === undefined || prop === undefined) return null;
  const lines = selectedGhostLines(ghost.id, state);
  if (lines === null) return null;
  const placeRight = prop.anchor.x + BUBBLE_GAP + BUBBLE_WIDTH <= width - BUBBLE_MARGIN;
  const x = placeRight
    ? prop.anchor.x + BUBBLE_GAP
    : prop.anchor.x - BUBBLE_GAP - BUBBLE_WIDTH;
  const y = clamp(prop.bounds.y + prop.bounds.height + 6, BUBBLE_MARGIN, height - BUBBLE_HEIGHT - BUBBLE_MARGIN);
  return {
    ghostId,
    anchor: { ...prop.anchor },
    bounds: { x: clamp(x, BUBBLE_MARGIN, width - BUBBLE_WIDTH - BUBBLE_MARGIN), y, width: BUBBLE_WIDTH, height: BUBBLE_HEIGHT },
    pointsRight: !placeRight,
    lines,
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function drawGhostLabels(
  ctx: CanvasRenderingContext2D,
  layout: SceneLayout,
  state: SceneState,
  skin: Skin,
): void {
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = '700 7px ui-monospace, SFMono-Regular, Consolas, monospace';
  for (const label of ghostLabelLayouts(layout.props, state.ghosts)) {
    ctx.fillStyle = skin.horror.levels[0];
    ctx.fillRect(label.bounds.x, label.bounds.y, label.bounds.width, label.bounds.height);
    ctx.fillStyle = skin.horror.accent;
    ctx.fillRect(label.bounds.x, label.bounds.y, 2, label.bounds.height);
    ctx.fillStyle = skin.horror.levels[3];
    ctx.fillText(label.text, label.bounds.x + LABEL_MARGIN, label.bounds.y + 1);
  }
  ctx.restore();
}

export function drawAgentStatuses(
  ctx: CanvasRenderingContext2D,
  frames: readonly AgentFrame[],
  state: SceneState,
  skin: Skin,
): void {
  ctx.save();
  ctx.font = '700 7px ui-monospace, SFMono-Regular, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const frame of frames) {
    const status = agentStatus(frame.look.agentId, state);
    const x = frame.head.x + 13 * frame.placement.scale;
    const y = frame.head.y - 2;
    drawStatus(ctx, x, y, status, skin);
    if (status === 'possessed' && isWorking(frame.look.agentId, state)) {
      drawStatus(ctx, x + STATUS_SIZE + 2, y, 'working', skin);
    }
  }
  ctx.restore();
}

function isWorking(agentId: string, state: SceneState): boolean {
  return state.runtimes.find((runtime) => runtime.agentId === agentId)?.run?.state === 'working';
}

function drawStatus(ctx: CanvasRenderingContext2D, x: number, y: number, status: AgentStatus, skin: Skin): void {
  const left = Math.round(x - STATUS_SIZE / 2);
  const top = Math.round(y - STATUS_SIZE / 2);
  ctx.fillStyle = statusColor(status, skin);
  ctx.fillRect(left, top, STATUS_SIZE, STATUS_SIZE);
  ctx.fillStyle = skin.horror.levels[0];
  ctx.fillRect(left + 1, top + 1, STATUS_SIZE - 2, STATUS_SIZE - 2);
  ctx.fillStyle = statusColor(status, skin);
  ctx.fillText(statusGlyph(status), left + STATUS_SIZE / 2, top + STATUS_SIZE / 2 + 0.5);
}

function statusColor(status: AgentStatus, skin: Skin): string {
  if (status === 'possessed') return skin.horror.accent;
  if (status === 'working') return '#d9a441';
  return '#75c995';
}

function statusGlyph(status: AgentStatus): string {
  if (status === 'possessed') return '!';
  if (status === 'working') return 'W';
  return '✓';
}

export function drawSelectedGhostBubble(
  ctx: CanvasRenderingContext2D,
  bubble: SelectedGhostBubble | null,
  skin: Skin,
): void {
  if (bubble === null) return;
  const { bounds, anchor, pointsRight, lines } = bubble;
  ctx.save();
  ctx.fillStyle = skin.horror.levels[0];
  ctx.strokeStyle = BUBBLE_TEXT;
  ctx.lineWidth = 1;
  ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.strokeRect(bounds.x + 0.5, bounds.y + 0.5, bounds.width - 1, bounds.height - 1);
  drawBubbleTip(ctx, bounds, anchor, pointsRight, skin);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '700 8px ui-monospace, SFMono-Regular, Consolas, monospace';
  ctx.fillStyle = BUBBLE_TEXT;
  ctx.fillText(lines[0], bounds.x + 7, bounds.y + 5);
  ctx.font = '600 7px ui-monospace, SFMono-Regular, Consolas, monospace';
  ctx.fillText(lines[1], bounds.x + 7, bounds.y + 18);
  if (lines[2] !== '') ctx.fillText(lines[2], bounds.x + 7, bounds.y + 29);
  ctx.fillStyle = BUBBLE_ACTION;
  ctx.fillText(lines[3], bounds.x + 7, bounds.y + 44);
  ctx.restore();
}

function drawBubbleTip(
  ctx: CanvasRenderingContext2D,
  bounds: Rect,
  anchor: Point,
  pointsRight: boolean,
  skin: Skin,
): void {
  const edgeX = pointsRight ? bounds.x + bounds.width : bounds.x;
  const direction = pointsRight ? 1 : -1;
  const centerY = clamp(anchor.y, bounds.y + 8, bounds.y + bounds.height - 8);
  ctx.fillStyle = skin.horror.levels[0];
  ctx.beginPath();
  ctx.moveTo(edgeX, centerY - 5);
  ctx.lineTo(anchor.x, anchor.y);
  ctx.lineTo(edgeX, centerY + 5);
  ctx.fill();
}
