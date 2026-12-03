import {
  SCENE_HEIGHT,
  SCENE_WIDTH,
  type AgentInfo,
  type Ghost,
  type PropKind,
} from '../contracts';

const MAX_VISIBLE_AGENTS = 6;
/** Up to this many agents share one row; more split into a back and a front row. */
const SINGLE_ROW_MAX = 3;
const AGENT_MARGIN_X = 34;
/** Character box at scale 1, standing on the floor to the left of its desk. */
const AGENT_WIDTH = 46;
const AGENT_HEIGHT = 70;
const SEAT_OFFSET_X = -36;
const DESK_OFFSET_X = 12;
const ROWS = {
  single: { floorY: 288, scale: 1 },
  back: { floorY: 230, scale: 0.74 },
  front: { floorY: 294, scale: 0.9 },
} as const;
export const PROP_SIZE = 56;

/** Five showcase slots fill the upper wall; overflow uses a separate lower row. */
const PROP_ANCHORS: readonly Point[] = [
  { x: 42, y: 44 },
  { x: 137, y: 44 },
  { x: 232, y: 44 },
  { x: 327, y: 44 },
  { x: 422, y: 44 },
  { x: 74, y: 120 },
  { x: 240, y: 120 },
  { x: 406, y: 120 },
];

const STAGE_SEVERITY = { cute: 1, suspicious: 2, scary: 3 } as const;
const KIND_SEVERITY = { wandering: 1, zombie: 2, possessing: 3 } as const;

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AgentRow = 'single' | 'back' | 'front';

export interface AgentPlacement {
  agentId: string;
  /** Floor point under the middle of the desk. */
  desk: Point;
  /** Floor point under the character's feet. */
  seat: Point;
  /** Drawing scale for the character and desk (back row is smaller). */
  scale: number;
  row: AgentRow;
  /** The character's body box. Also the haunted-layer and hover bounds. */
  protectedArea: Rect;
  head: Point;
  clickArea: Rect;
}

export interface PropPlacement {
  ghostId: string;
  ruleFile: string;
  kind: PropKind;
  anchor: Point;
  bounds: Rect;
}

export interface SceneLayout {
  agents: readonly AgentPlacement[];
  props: readonly PropPlacement[];
  hiddenAgents: number;
  hiddenGhosts: number;
}

/**
 * Places up to six agents beside their desks (one row for three or fewer, a
 * back and a front row otherwise) and assigns the most severe ghosts to wall anchors.
 */
export function computeLayout(
  agents: readonly AgentInfo[],
  ghosts: readonly Ghost[],
): SceneLayout {
  const visibleAgents = agents.slice(0, MAX_VISIBLE_AGENTS);
  const orderedGhosts = orderGhosts(ghosts);

  return {
    agents: visibleAgents.map((agent, index) => createAgentPlacement(agent, slotFor(index, visibleAgents.length))),
    props: orderedGhosts.slice(0, PROP_ANCHORS.length).map(createPropPlacement),
    hiddenAgents: Math.max(0, agents.length - MAX_VISIBLE_AGENTS),
    hiddenGhosts: Math.max(0, ghosts.length - PROP_ANCHORS.length),
  };
}

interface AgentSlot {
  row: AgentRow;
  index: number;
  count: number;
}

/** Back row gets the first half (rounded up), front row the rest. */
function slotFor(index: number, visibleCount: number): AgentSlot {
  if (visibleCount <= SINGLE_ROW_MAX) return { row: 'single', index, count: visibleCount };
  const backCount = Math.ceil(visibleCount / 2);
  return index < backCount
    ? { row: 'back', index, count: backCount }
    : { row: 'front', index: index - backCount, count: visibleCount - backCount };
}

function createAgentPlacement(agent: AgentInfo, slot: AgentSlot): AgentPlacement {
  const { floorY, scale } = ROWS[slot.row];
  const centerX = slotCenterX(slot.index, slot.count);
  const seat = { x: centerX + SEAT_OFFSET_X * scale, y: floorY };
  const width = AGENT_WIDTH * scale;
  const height = AGENT_HEIGHT * scale;
  const protectedArea = { x: seat.x - width / 2, y: floorY - height, width, height };

  return {
    agentId: agent.id,
    desk: { x: centerX + DESK_OFFSET_X * scale, y: floorY },
    seat,
    scale,
    row: slot.row,
    protectedArea,
    head: { x: seat.x, y: floorY - height },
    clickArea: { ...protectedArea },
  };
}

function slotCenterX(index: number, count: number): number {
  if (count <= 0) return SCENE_WIDTH / 2;
  const usableWidth = SCENE_WIDTH - AGENT_MARGIN_X * 2;
  return AGENT_MARGIN_X + (usableWidth * (index + 0.5)) / count;
}

function createPropPlacement(
  entry: OrderedGhost, index: number): PropPlacement {
  const anchor = PROP_ANCHORS[index]!;

  return {
    ghostId: entry.ghost.id,
    ruleFile: entry.ghost.ruleFile,
    kind: propKindForRuleFile(entry.ghost.ruleFile),
    anchor: { ...anchor },
    bounds: centeredRect(anchor, PROP_SIZE, PROP_SIZE),
  };
}

function centeredRect(center: Point, width: number, height: number): Rect {
  return {
    x: center.x - width / 2,
    y: center.y - height / 2,
    width,
    height,
  };
}

function propKindForRuleFile(ruleFile: string): PropKind {
  if (ruleFile.startsWith('.kiro/agents/')) {
    return 'board';
  }

  if (ruleFile.startsWith('.kiro/hooks/')) {
    return 'clock';
  }

  return 'scroll';
}

interface OrderedGhost {
  ghost: Ghost;
  index: number;
}

function orderGhosts(ghosts: readonly Ghost[]): OrderedGhost[] {
  return ghosts
    .map((ghost, index) => ({ ghost, index }))
    .sort(compareGhostSeverity);
}

function compareGhostSeverity(first: OrderedGhost, second: OrderedGhost): number {
  const stageDifference = STAGE_SEVERITY[second.ghost.maxStage] - STAGE_SEVERITY[first.ghost.maxStage];
  if (stageDifference !== 0) {
    return stageDifference;
  }

  const kindDifference = KIND_SEVERITY[second.ghost.kind] - KIND_SEVERITY[first.ghost.kind];
  if (kindDifference !== 0) {
    return kindDifference;
  }

  if (first.ghost.id < second.ghost.id) {
    return -1;
  }
  if (first.ghost.id > second.ghost.id) {
    return 1;
  }

  return first.index - second.index;
}

export function isRectInsideScene(rect: Rect): boolean {
  return (
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.x + rect.width <= SCENE_WIDTH &&
    rect.y + rect.height <= SCENE_HEIGHT
  );
}
