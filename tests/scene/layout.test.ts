import fc from 'fast-check';
import type { AgentInfo, Ghost, GhostKind, Stage } from '../../src/contracts';
import {
  computeLayout,
  isRectInsideScene,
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
          expect(layout.props.length).toBe(Math.min(ghostCount, 8));
        },
      ),
    );
  });

  it('reports hidden agents beyond six while keeping visible desks evenly spaced in each row', () => {
    const layout = computeLayout(createAgents(8), []);
    const rows = ['back', 'front'].map((row) => layout.agents.filter((placement) => placement.row === row));
    const gapsPerRow = rows.map((placements) => placements
      .slice(1)
      .map((placement, index) => placement.desk.x - placements[index]!.desk.x));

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
    for (const gaps of gapsPerRow) {
      expect(gaps.every((gap) => gap > 0 && Math.abs(gap - gaps[0]!) < 0.000_000_000_1)).toBe(true);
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
