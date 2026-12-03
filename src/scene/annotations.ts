import { SCENE_HEIGHT, SCENE_WIDTH, type EvidenceCode, type Ghost, type SceneState, type Skin } from '../contracts';
import type { AgentFrame } from './actorLayer';
import {
  DORMANT_STATUS_SIZE,
  STATUS_BADGE_GAP,
  STATUS_GAP,
  STATUS_SIZE,
  badgeCenterY,
  statusGroupWidth,
  type AgentBadge,
} from './badges';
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
const LABEL_CHARACTER_WIDTH = 4.9;
const LABEL_HEIGHT = 12;
const LABEL_GAP = 3;
const LABEL_MARGIN = 4;
const BUBBLE_WIDTH = 250;
const BUBBLE_HEIGHT = 58;
const BUBBLE_MARGIN = 4;
const BUBBLE_GAP = 16;
const BUBBLE_TEXT = '#ece4d6';
const BUBBLE_ACTION = '#f1c56d';

export type AgentStatus = 'working' | 'possessed' | 'unaffected';
export type PossessionAlert = 'none' | 'dormant' | 'active';

export interface AgentStatusMarker {
  readonly status: AgentStatus;
  readonly possession: PossessionAlert;
  readonly bounds: Rect;
}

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

/** Places each readable label below its prop without covering any wall object. */
export function ghostLabelLayouts(
  props: readonly PropPlacement[],
  ghosts: readonly Ghost[],
): readonly GhostLabelLayout[] {
  const ghostsById = new Map(ghosts.map((ghost) => [ghost.id, ghost]));
  const propBounds = props.map((prop) => prop.bounds);
  return props.reduce<GhostLabelLayout[]>((placed, prop) => {
    const ghost = ghostsById.get(prop.ghostId);
    if (ghost === undefined) return placed;
    const text = ghostLabelText(ghost);
    const width = text.length * LABEL_CHARACTER_WIDTH + LABEL_MARGIN * 2;
    const initial = {
      x: clamp(prop.anchor.x - width / 2, 1, SCENE_WIDTH - width - 1),
      y: prop.bounds.y + prop.bounds.height + LABEL_GAP,
      width,
      height: LABEL_HEIGHT,
    };
    const occupied = [...propBounds, ...placed.map((label) => label.bounds)];
    const bounds = dropBelowOverlaps(initial, occupied);
    return [...placed, { ghostId: ghost.id, text, bounds }];
  }, []);
}

function dropBelowOverlaps(initial: Rect, occupied: readonly Rect[]): Rect {
  const collision = occupied.find((bounds) => rectanglesOverlap(initial, bounds));
  if (collision === undefined) return initial;
  const nextY = collision.y + collision.height + LABEL_GAP;
  const moved = { ...initial, y: nextY };
  return nextY + LABEL_HEIGHT <= SCENE_HEIGHT - 1
    ? dropBelowOverlaps(moved, occupied)
    : { ...initial, y: SCENE_HEIGHT - LABEL_HEIGHT - 1 };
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

export function possessionAlert(agentId: string, state: SceneState): PossessionAlert {
  const ghostIds = state.ghosts
    .filter((ghost) => ghost.possesses.includes(agentId))
    .map((ghost) => ghost.id);
  if (ghostIds.length === 0) return 'none';
  const spreading = state.hauntings.some((haunting) => ghostIds.includes(haunting.ghostId) && haunting.spread > 0);
  return spreading ? 'active' : 'dormant';
}

/**
 * Attaches status markers to the right of the agent's badge on the badge's vertical center.
 * Agents without a badge get the same markers centered over their head at that height.
 */
export function agentStatusMarkers(
  frame: AgentFrame,
  state: SceneState,
  badge: AgentBadge | null = null,
): readonly AgentStatusMarker[] {
  const status = agentStatus(frame.look.agentId, state);
  const possession = possessionAlert(frame.look.agentId, state);
  const statuses: readonly AgentStatus[] = status === 'possessed' && isWorking(frame.look.agentId, state)
    ? ['possessed', 'working']
    : [status];
  const widths = statuses.map((current) => (
    current === 'possessed' && possession === 'dormant' ? DORMANT_STATUS_SIZE : STATUS_SIZE
  ));
  const firstLeft = badge === null
    ? frame.head.x - statusGroupWidth(widths) / 2
    : badge.x + badge.width / 2 + STATUS_BADGE_GAP;
  const top = badgeCenterY(frame.head) - STATUS_SIZE / 2;
  return statuses.map((current, index) => ({
    status: current,
    possession: current === 'possessed' ? possession : 'none',
    bounds: {
      x: firstLeft + widths.slice(0, index).reduce((total, width) => total + width + STATUS_GAP, 0),
      y: top,
      width: widths[index]!,
      height: STATUS_SIZE,
    },
  }));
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
  ctx.font = '700 8px ui-monospace, SFMono-Regular, Consolas, monospace';
  for (const label of ghostLabelLayouts(layout.props, state.ghosts)) {
    ctx.fillStyle = skin.horror.levels[0];
    ctx.fillRect(label.bounds.x, label.bounds.y, label.bounds.width, label.bounds.height);
    ctx.strokeStyle = skin.horror.levels[2];
    ctx.lineWidth = 1;
    ctx.strokeRect(label.bounds.x + 0.5, label.bounds.y + 0.5, label.bounds.width - 1, label.bounds.height - 1);
    ctx.fillStyle = skin.horror.accent;
    ctx.fillRect(label.bounds.x, label.bounds.y, 2, label.bounds.height);
    ctx.fillStyle = skin.horror.levels[3];
    ctx.fillText(label.text, label.bounds.x + LABEL_MARGIN, label.bounds.y + 2);
  }
  ctx.restore();
}

export function drawAgentStatuses(
  ctx: CanvasRenderingContext2D,
  frames: readonly AgentFrame[],
  state: SceneState,
  skin: Skin,
  badges: ReadonlyMap<string, AgentBadge>,
): void {
  ctx.save();
  ctx.font = '700 7px ui-monospace, SFMono-Regular, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const frame of frames) {
    const badge = badges.get(frame.look.agentId) ?? null;
    for (const marker of agentStatusMarkers(frame, state, badge)) drawStatus(ctx, marker, skin);
  }
  ctx.restore();
}

function isWorking(agentId: string, state: SceneState): boolean {
  return state.runtimes.find((runtime) => runtime.agentId === agentId)?.run?.state === 'working';
}

function drawStatus(ctx: CanvasRenderingContext2D, marker: AgentStatusMarker, skin: Skin): void {
  const { bounds, possession, status } = marker;
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  if (status === 'possessed' && possession === 'dormant') {
    ctx.fillStyle = skin.horror.levels[2];
    ctx.fillText('•', centerX, centerY + 0.5);
    return;
  }
  ctx.fillStyle = statusColor(status, skin);
  ctx.fillRect(Math.round(bounds.x), Math.round(bounds.y), bounds.width, bounds.height);
  ctx.fillStyle = skin.horror.levels[0];
  ctx.fillRect(Math.round(bounds.x) + 1, Math.round(bounds.y) + 1, bounds.width - 2, bounds.height - 2);
  ctx.fillStyle = statusColor(status, skin);
  ctx.fillText(statusGlyph(status), centerX, centerY + 0.5);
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
