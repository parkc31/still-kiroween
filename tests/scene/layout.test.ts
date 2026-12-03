import fc from 'fast-check';
import type { AgentInfo, Ghost, GhostKind, Stage } from '../../src/contracts';
import { ghostLabelLayouts } from '../../src/scene/annotations';
import {
  computeLayout,
  agentPairJitter,
  ghostPropJitter,
  isRectInsideScene,
  MAX_VISIBLE_PROPS,
  ROOM_TREE,
  ROOM_WINDOW,
  type Rect,
} from '../../src/scene/layout';

const GHOST_KINDS: readonly GhostKind[] = ['possessing', 'zombie', 'wandering'];
const STAGES: readonly Stage[] = ['cute', 'suspicious', 'scary'];
const RULE_DIRECTORIES = [
  '.kiro/steering/',
  '.kiro/agents/',
  '.kiro/hooks/',
] as const;

function createAgents(count: number): AgentInfo[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `agent-${index}`,
    displayName: `Agent ${index}`,
    resources: [],
    isDefault: false,
  }));
}

function createGhosts(count: number): Ghost[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `ghost-${index}`,
    ruleFile: `${RULE_DIRECTORIES[index % RULE_DIRECTORIES.length]!}rule-${index}`,
    kind: GHOST_KINDS[index % GHOST_KINDS.length]!,
    evidence: [],
    maxStage: STAGES[index % STAGES.length]!,
    possesses: [],
    since: '2026-11-01',
  }));
}

function rectanglesOverlap(first: Rect, second: Rect): boolean {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

function hasNoOverlaps(rectangles: readonly Rect[]): boolean {
  return rectangles.every((rectangle, index) =>
    rectangles.slice(index + 1).every((other) => !rectanglesOverlap(rectangle, other)),
  );
}

describe('computeLayout', () => {
  it('keeps all visible agent areas and rule props inside the logical scene without overlaps', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }),
        fc.integer({ min: 0, max: 8 }),
        (agentCount, ghostCount) => {
          const layout = computeLayout(createAgents(agentCount), createGhosts(ghostCount));
          const characterAreas = layout.agents.map((placement) => placement.protectedArea);
          const propAreas = layout.props.map((placement) => placement.bounds);

          expect(characterAreas.every(isRectInsideScene)).toBe(true);
          expect(propAreas.every(isRectInsideScene)).toBe(true);
          expect(hasNoOverlaps(characterAreas)).toBe(true);
          expect(hasNoOverlaps(propAreas)).toBe(true);
          expect(layout.agents.length).toBe(Math.min(agentCount, 6));
          expect(layout.props.length).toBe(Math.min(ghostCount, MAX_VISIBLE_PROPS));
        },
      ),
    );
  });

  it('reports hidden agents beyond six while preserving stable left-to-right row order', () => {
    const layout = computeLayout(createAgents(8), []);
    const repeated = computeLayout(createAgents(8), []);
    const rows = ['back', 'front'].map((row) => layout.agents.filter((placement) => placement.row === row));

    expect(layout).toEqual(repeated);
    expect(layout.hiddenAgents).toBe(2);
    expect(layout.agents.map((placement) => placement.agentId)).toEqual([
      'agent-0',
      'agent-1',
      'agent-2',
      'agent-3',
      'agent-4',
      'agent-5',
    ]);
    expect(rows.map((placements) => placements.length)).toEqual([3, 3]);
    for (const placements of rows) {
      expect(placements.slice(1).every((placement, index) => placement.desk.x > placements[index]!.desk.x)).toBe(true);
    }
  });

  it('keeps seeded pair and prop variation restrained while preserving pair geometry', () => {
    const agents = createAgents(6);
    const ghosts = createGhosts(8);
    const layout = computeLayout(agents, ghosts);
    const pairJitters = agents.map((agent) => agentPairJitter(agent.id));
    const propJitters = ghosts.map((ghost) => ghostPropJitter(ghost.id));

    expect(pairJitters.every(({ x, y }) => Math.abs(x) <= 4 && Math.abs(y) <= 2)).toBe(true);
    expect(propJitters.every(({ x, y }) => Math.abs(x) <= 2 && Math.abs(y) <= 2)).toBe(true);
    expect(new Set(pairJitters.map(({ x, y }) => `${x}:${y}`)).size).toBeGreaterThan(1);
    for (const placement of layout.agents) {
      expect(placement.desk.x - placement.seat.x).toBeCloseTo(48 * placement.scale, 10);
      expect(placement.desk.y).toBe(placement.seat.y);
    }
  });

  it('keeps all varied wall props and evidence labels readable without overlap', () => {
    const ghosts = createGhosts(8);
    const layout = computeLayout([], ghosts);
    const labels = ghostLabelLayouts(layout.props, ghosts);
    const occupied = [...layout.props.map(({ bounds }) => bounds), ...labels.map(({ bounds }) => bounds)];

    expect(labels).toHaveLength(MAX_VISIBLE_PROPS);
    expect(occupied.every(isRectInsideScene)).toBe(true);
    expect(hasNoOverlaps(occupied)).toBe(true);
  });

  it('keeps every visible prop and its widest label clear of the window, the tree, and each other', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      for (let count = 1; count <= MAX_VISIBLE_PROPS; count += 1) {
        const ghosts = createGhosts(count).map((ghost) => ({
          ...ghost,
          id: `seed-${seed}-ghost-${ghost.id}`,
          evidence: [{ code: 'legacy-agent' as const, line: 1, message: 'm', excerpt: 'e' }],
        }));
        const layout = computeLayout(createAgents(3), ghosts);
        const labels = ghostLabelLayouts(layout.props, ghosts);
        const occupied = [...layout.props.map(({ bounds }) => bounds), ...labels.map(({ bounds }) => bounds)];

        expect(layout.props).toHaveLength(count);
        expect(labels).toHaveLength(count);
        expect(occupied.every(isRectInsideScene)).toBe(true);
        expect(hasNoOverlaps(occupied)).toBe(true);
        expect(occupied.some((bounds) => rectanglesOverlap(bounds, ROOM_WINDOW))).toBe(false);
        expect(occupied.some((bounds) => rectanglesOverlap(bounds, ROOM_TREE))).toBe(false);
        for (const [index, label] of labels.entries()) {
          const prop = layout.props[index]!.bounds;
          expect(label.bounds.y).toBe(prop.y + prop.height + 3);
        }
      }
    }
  });

  it('keeps three or fewer agents in one full-size row with each desk to the right of its character', () => {
    for (const count of [1, 2, 3]) {
      const layout = computeLayout(createAgents(count), []);
      expect(layout.agents.every((placement) => placement.row === 'single' && placement.scale === 1)).toBe(true);
      expect(layout.agents.every((placement) => placement.desk.x > placement.seat.x)).toBe(true);
    }
  });

  it('draws the back row smaller and higher than the front row so the rows never overlap', () => {
    const layout = computeLayout(createAgents(6), []);
    const back = layout.agents.filter((placement) => placement.row === 'back');
    const front = layout.agents.filter((placement) => placement.row === 'front');
    const backBottom = Math.max(...back.map((placement) => placement.protectedArea.y + placement.protectedArea.height));
    const frontTop = Math.min(...front.map((placement) => placement.protectedArea.y));
    expect(back[0]!.scale).toBeLessThan(front[0]!.scale);
    expect(backBottom).toBeLessThanOrEqual(frontTop);
  });

  it('fills anchors with the most severe ghosts and maps their file groups to props', () => {
    const ghosts = [
      {
        ...createGhosts(1)[0]!,
        id: 'cute-wandering',
        ruleFile: '.kiro/steering/cute.md',
        kind: 'wandering' as const,
        maxStage: 'cute' as const,
      },
      {
        ...createGhosts(1)[0]!,
        id: 'scary-zombie',
        ruleFile: '.kiro/hooks/legacy.kiro.hook',
        kind: 'zombie' as const,
        maxStage: 'scary' as const,
      },
      {
        ...createGhosts(1)[0]!,
        id: 'suspicious-possessing',
        ruleFile: '.kiro/agents/api.json',
        kind: 'possessing' as const,
        maxStage: 'suspicious' as const,
      },
    ];

    const layout = computeLayout([], ghosts);

    expect(layout.props.map((prop) => prop.ghostId)).toEqual([
      'scary-zombie',
      'suspicious-possessing',
      'cute-wandering',
    ]);
    expect(layout.props.map((prop) => prop.kind)).toEqual(['clock', 'board', 'scroll']);
  });
});
