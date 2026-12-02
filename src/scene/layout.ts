import {
  SCENE_HEIGHT,
  SCENE_WIDTH,
  type AgentInfo,
  type Ghost,
  type PropKind,
} from '../contracts';

const MAX_VISIBLE_AGENTS = 6;
const AGENT_MARGIN_X = 44;
const AGENT_TOP = 172;
const AGENT_WIDTH = 64;
const AGENT_HEIGHT = 84;
const HEAD_OFFSET_Y = 24;
const DESK_Y = 268;
const PROP_WIDTH = 28;
const PROP_HEIGHT = 28;

const PROP_ANCHORS: readonly Point[] = [
  { x: 36, y: 42 },
  { x: 106, y: 42 },
  { x: 176, y: 42 },
  { x: 246, y: 42 },
  { x: 306, y: 42 },
  { x: 150, y: 92 },
  { x: 230, y: 92 },
  { x: 300, y: 92 },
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

export interface AgentPlacement {
  agentId: string;
  desk: Point;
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
 * Places the first six agents at evenly spaced desks and assigns the most
 * severe ghosts to non-overlapping wall anchors.
 */
export function computeLayout(
  agents: readonly AgentInfo[],
  ghosts: readonly Ghost[],
): SceneLayout {
  const visibleAgents = agents.slice(0, MAX_VISIBLE_AGENTS);
  const orderedGhosts = orderGhosts(ghosts);

  return {
    agents: visibleAgents.map((agent, index) =>
      createAgentPlacement(agent, index, visibleAgents.length),
    ),
    props: orderedGhosts.slice(0, PROP_ANCHORS.length).map(createPropPlacement),
    hiddenAgents: Math.max(0, agents.length - MAX_VISIBLE_AGENTS),
    hiddenGhosts: Math.max(0, ghosts.length - PROP_ANCHORS.length),
  };
}

function createAgentPlacement(
  agent: AgentInfo,
  index: number,
  visibleCount: number,
): AgentPlacement {
  const x = agentCenterX(index, visibleCount);
  const protectedArea = {
    x: x - AGENT_WIDTH / 2,
    y: AGENT_TOP,
    width: AGENT_WIDTH,
    height: AGENT_HEIGHT,
  };

  return {
    agentId: agent.id,
    desk: { x, y: DESK_Y },
    protectedArea,
    head: { x, y: AGENT_TOP + HEAD_OFFSET_Y },
    clickArea: { ...protectedArea },
  };
}

function agentCenterX(index: number, visibleCount: number): number {
  if (visibleCount === 0) {
    return SCENE_WIDTH / 2;
  }

  const usableWidth = SCENE_WIDTH - AGENT_MARGIN_X * 2;
  return AGENT_MARGIN_X + (usableWidth * (index + 0.5)) / visibleCount;
}

function createPropPlacement(
  entry: OrderedGhost, index: number): PropPlacement {
  const anchor = PROP_ANCHORS[index]!;

  return {
    ghostId: entry.ghost.id,
    ruleFile: entry.ghost.ruleFile,
    kind: propKindForRuleFile(entry.ghost.ruleFile),
    anchor: { ...anchor },
    bounds: centeredRect(anchor, PROP_WIDTH, PROP_HEIGHT),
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
