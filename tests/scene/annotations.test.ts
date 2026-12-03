import { describe, expect, it, vi } from 'vitest';
import type { EvidenceCode, Ghost, SceneState } from '../../src/contracts';
import {
  agentStatus,
  agentStatusMarkers,
  drawGhostLabels,
  drawSelectedGhostBubble,
  ghostLabelLayouts,
  ghostLabelText,
  possessionAlert,
  selectedGhostBubble,
} from '../../src/scene/annotations';
import type { AgentFrame } from '../../src/scene/actorLayer';
import { hitTarget, selectedGhostLines } from '../../src/scene/interaction';
import { computeLayout, isRectInsideScene, type Rect } from '../../src/scene/layout';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

const CODES: readonly EvidenceCode[] = ['dead-path', 'legacy-hook', 'legacy-agent', 'zero-match', 'broken-hook'];
const LABELS = ['DEAD PATH', 'LEGACY HOOK', 'LEGACY AGENT', 'ZERO MATCH', 'BROKEN HOOK'];

function ghost(code: EvidenceCode, index: number): Ghost {
  return {
    id: `ghost-${index}`,
    ruleFile: `.kiro/steering/rule-${index}.md`,
    kind: code === 'dead-path' ? 'possessing' : code.startsWith('legacy') ? 'zombie' : 'wandering',
    evidence: [{ code, line: 12 + index, message: `Evidence summary ${index}`, excerpt: `excerpt ${index}` }],
    maxStage: code === 'dead-path' ? 'scary' : 'suspicious',
    possesses: code === 'dead-path' ? ['worker'] : [],
    since: '2026-10-01',
  };
}

function state(): SceneState {
  const ghosts = CODES.map(ghost);
  return {
    agents: [
      { id: 'worker', displayName: 'Worker', resources: [], isDefault: false },
      { id: 'idle', displayName: 'Idle', resources: [], isDefault: false },
    ],
    runtimes: [
      { agentId: 'worker', run: null },
      {
        agentId: 'idle',
        run: {
          runId: 'run', spec: 'scene', agent: 'idle', model: 'Terra', state: 'working', task: 'Draw',
          iteration: 1, tasksDone: 1, tasksTotal: 2,
          startedAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
        },
      },
    ],
    ghosts,
    hauntings: ghosts.map((entry) => ({ ghostId: entry.id, stage: 'suspicious', daysNeglected: 20, spread: 0.3, final: false })),
    exorcised: [],
    selectedGhostId: 'ghost-0',
    reducedMotion: false,
  };
}

function overlaps(first: Rect, second: Rect): boolean {
  return first.x < second.x + second.width && first.x + first.width > second.x
    && first.y < second.y + second.height && first.y + first.height > second.y;
}

function context(): CanvasRenderingContext2D {
  return {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'start', textBaseline: 'alphabetic',
    save: vi.fn(), restore: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), fillText: vi.fn(),
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), fill: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

function agentFrame(agentId: string): AgentFrame {
  const agent = { id: agentId, displayName: agentId, resources: [], isDefault: false };
  const placement = computeLayout([agent], []).agents[0]!;
  return {
    placement,
    actor: { agentId, pose: 'seated', position: { x: 0, y: 0 }, frame: 0, elapsedMs: 0, runState: null },
    look: { agentId, displayName: agentId, model: null, index: 0 },
    x: placement.seat.x,
    y: placement.seat.y,
    sx: 1,
    sy: 1,
    head: { x: 100, y: 80 },
    bodyArea: placement.protectedArea,
    clickArea: placement.clickArea,
    haunted: 0,
    eyes: [],
  };
}

describe('scene annotations', () => {
  it('maps all five evidence codes to readable labels that never cover wall props', () => {
    const current = state();
    const layout = computeLayout(current.agents, current.ghosts);
    const labels = ghostLabelLayouts(layout.props, current.ghosts);
    const wallObjects = [...layout.props.map((prop) => prop.bounds), ...labels.map((label) => label.bounds)];

    expect(current.ghosts.map(ghostLabelText)).toEqual(LABELS);
    expect(layout.props).toHaveLength(5);
    expect(labels).toHaveLength(5);
    expect(layout.props.every((prop) => prop.bounds.width >= 56 && prop.bounds.height >= 56)).toBe(true);
    expect(wallObjects.every(isRectInsideScene)).toBe(true);
    expect(wallObjects.every((bounds, index) => wallObjects.slice(index + 1).every((other) => !overlaps(bounds, other)))).toBe(true);
  });

  it('distinguishes possessed, working, and unaffected agents without relying on color alone', () => {
    const base = state();
    const current = {
      ...base,
      agents: [...base.agents, { id: 'healthy', displayName: 'Healthy', resources: [], isDefault: false }],
    };
    expect(agentStatus('worker', current)).toBe('possessed');
    expect(agentStatus('idle', current)).toBe('working');
    expect(agentStatus('healthy', current)).toBe('unaffected');
  });

  it('reserves the same non-overlapping status slot and softens dormant possession', () => {
    const active = state();
    const dormant = {
      ...active,
      hauntings: active.hauntings.map((haunting) => ({ ...haunting, spread: 0 })),
    };
    const possessedFrame = agentFrame('worker');
    const healthyFrame = agentFrame('healthy');
    const dormantMarker = agentStatusMarkers(possessedFrame, dormant)[0]!;
    const healthyMarker = agentStatusMarkers(healthyFrame, dormant)[0]!;

    expect(possessionAlert('worker', dormant)).toBe('dormant');
    expect(possessionAlert('worker', active)).toBe('active');
    expect(dormantMarker.possession).toBe('dormant');
    expect(dormantMarker.bounds.x + dormantMarker.bounds.width / 2).toBeCloseTo(possessedFrame.head.x, 10);
    expect(healthyMarker.bounds.x + healthyMarker.bounds.width / 2)
      .toBeCloseTo(dormantMarker.bounds.x + dormantMarker.bounds.width / 2, 10);
    expect(healthyMarker.bounds.y).toBe(dormantMarker.bounds.y);
  });

  it('keeps selected evidence inside the scene and makes the whole bubble clickable', () => {
    const current = state();
    const layout = computeLayout(current.agents, current.ghosts);
    const bubble = selectedGhostBubble(layout, current);

    expect(selectedGhostLines('ghost-0', current)).toEqual([
      'rule-0.md:12',
      'Evidence summary 0',
      '',
      'Click again to exorcise',
    ]);
    expect(bubble).not.toBeNull();
    expect(bubble!.bounds.x).toBeGreaterThanOrEqual(0);
    expect(bubble!.bounds.y).toBeGreaterThanOrEqual(0);
    expect(bubble!.bounds.x + bubble!.bounds.width).toBeLessThanOrEqual(480);
    expect(bubble!.bounds.y + bubble!.bounds.height).toBeLessThanOrEqual(300);
    expect(hitTarget(layout, { x: bubble!.bounds.x + 20, y: bubble!.bounds.y + 20 }, bubble)).toEqual({ kind: 'prop', id: 'ghost-0' });
  });

  it('wraps the complete evidence sentence across two readable lines', () => {
    const base = state();
    const summary = 'This steering rule points to a missing file that no agent can load during a task.';
    const current = {
      ...base,
      ghosts: base.ghosts.map((entry, index) => index === 0 ? {
        ...entry,
        evidence: [{ ...entry.evidence[0]!, message: summary }],
      } : entry),
    };
    const lines = selectedGhostLines('ghost-0', current);

    expect(lines).not.toBeNull();
    expect(`${lines![1]} ${lines![2]}`).toBe(summary);
    expect(lines![1].length).toBeGreaterThan(0);
    expect(lines![2].length).toBeGreaterThan(0);
    expect(lines!.join('')).not.toContain('…');
  });

  it('draws every label and all selected-bubble lines', () => {
    const current = state();
    const layout = computeLayout(current.agents, current.ghosts);
    const ctx = context();
    drawGhostLabels(ctx, layout, current, placeholderSkin);
    drawSelectedGhostBubble(ctx, selectedGhostBubble(layout, current), placeholderSkin);
    const text = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(([value]) => value);
    expect(text).toEqual(expect.arrayContaining([...LABELS, 'rule-0.md:12', 'Evidence summary 0', 'Click again to exorcise']));
  });
});
