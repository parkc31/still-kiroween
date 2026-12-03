import { describe, expect, it, vi } from 'vitest';
import type { AgentInfo, AgentRuntime, Ghost, SceneState } from '../../src/contracts';
import { agentFrames } from '../../src/scene/actorLayer';
import { agentStatusMarkers } from '../../src/scene/annotations';
import {
  BADGE_HEIGHT,
  STATUS_BADGE_GAP,
  agentBadges,
  badgeGlitchAmount,
  fitBadgeText,
  type BadgeMeasure,
} from '../../src/scene/badges';
import { CELL_NONE, type FieldResult } from '../../src/scene/field';
import { computeLayout, type Rect } from '../../src/scene/layout';
import { renderFrame } from '../../src/scene/render';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

/** Roughly the clay skin's 8px badge font: 4.6 units per character plus 7 units of padding a side. */
const measure: BadgeMeasure = (text) => Math.max(32, Array.from(text).length * 4.6 + 14);

const NAMES = ['API Dev', 'Tester', 'Build Error Resolver', 'Security Reviewer', 'TypeScript Reviewer', 'Planner'];

function agents(count: number): AgentInfo[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `agent-${index}`, displayName: NAMES[index % NAMES.length]!, resources: [], isDefault: false,
  }));
}

function runtime(agentId: string, model = 'GPT-5.6 Terra'): AgentRuntime {
  return {
    agentId,
    run: {
      runId: `run-${agentId}`, spec: 'scene', agent: agentId, model, state: 'working', task: 'Draw',
      iteration: 1, tasksDone: 1, tasksTotal: 2,
      startedAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
    },
  };
}

function ghost(possesses: readonly string[]): Ghost {
  return {
    id: 'ghost-0', ruleFile: '.kiro/steering/code-style.md', kind: 'possessing',
    evidence: [{ code: 'dead-path', message: 'Missing file.', excerpt: '`missing.md`' }],
    maxStage: 'scary', possesses: [...possesses], since: '2026-10-01',
  };
}

function state(count: number, spread: number, withRuns = true): SceneState {
  const list = agents(count);
  return {
    agents: list,
    runtimes: list.map((agent) => (withRuns ? runtime(agent.id) : { agentId: agent.id, run: null })),
    ghosts: [ghost([list[0]!.id])],
    hauntings: [{ ghostId: 'ghost-0', stage: spread > 0 ? 'suspicious' : 'cute', daysNeglected: 10, spread, final: false }],
    exorcised: [],
    selectedGhostId: null,
    reducedMotion: true,
  };
}

function field(): FieldResult {
  return { cells: new Uint8Array(120 * 75).fill(CELL_NONE), columns: 120, rows: 75, cellSize: 4, ratio: 0 };
}

function framesFor(current: SceneState) {
  const layout = computeLayout(current.agents, current.ghosts);
  return agentFrames({ placements: layout.agents, state: current, actors: [], field: field(), timeMs: 0, pokes: [] });
}

function overlaps(first: Rect, second: Rect): boolean {
  return first.x < second.x + second.width && first.x + first.width > second.x
    && first.y < second.y + second.height && first.y + first.height > second.y;
}

function context(): CanvasRenderingContext2D {
  return {
    fillStyle: '', strokeStyle: '', globalAlpha: 1, lineWidth: 1, font: '', textAlign: 'start',
    textBaseline: 'alphabetic', filter: 'none',
    save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), closePath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(),
    bezierCurveTo: vi.fn(), arcTo: vi.fn(), arc: vi.fn(), rect: vi.fn(), clip: vi.fn(), fill: vi.fn(),
    stroke: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), fillText: vi.fn(), setLineDash: vi.fn(),
    translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

describe('agent badges', () => {
  it('never glitches a badge while its possessing ghost has not spread', () => {
    const dormant = state(3, 0);
    for (let phase = 0; phase < 24; phase += 1) {
      expect(badgeGlitchAmount('agent-0', dormant, phase)).toBe(0);
    }
    expect(badgeGlitchAmount('agent-0', state(3, 0.1), 0)).toBeGreaterThan(0);
    expect(badgeGlitchAmount('agent-1', state(3, 0.1), 0)).toBe(0);
  });

  it('draws clean badge text with zero glitch at spread 0 on every phase', () => {
    const drawBadge = vi.fn();
    const skin = { ...placeholderSkin, id: 'badge-test', drawBadge };
    const dormant = { ...state(3, 0), reducedMotion: false };
    for (let phase = 0; phase < 12; phase += 1) {
      renderFrame(context(), { state: dormant, elapsedMs: phase * 100, phase }, skin);
    }

    expect(drawBadge.mock.calls.length).toBeGreaterThan(0);
    expect(drawBadge.mock.calls.every(([, , , , glitch]) => glitch === 0)).toBe(true);
    expect(drawBadge.mock.calls.every(([, label]) => !/[▒░▓]/u.test(String(label)))).toBe(true);
  });

  it('tells agents on the same model apart by display name', () => {
    const current = state(3, 0);
    const badges = agentBadges(framesFor(current), current, measure);
    const texts = [...badges.values()].map((badge) => badge.text);

    expect(texts.slice(0, 2)).toEqual(['API Dev · Terra', 'Tester · Terra']);
    expect(texts[2]).toMatch(/^Build Error R.*… · Terra$/u);
    expect(new Set(texts).size).toBe(3);
    expect(texts.every((text) => !text.includes('GPT'))).toBe(true);
  });

  it('keeps every badge and its status markers apart for one to six agents', () => {
    for (const [count, spread] of Array.from({ length: 6 }, (_, index) => [[index + 1, 0], [index + 1, 0.4]] as const).flat()) {
      const current = state(count, spread);
      const frames = framesFor(current);
      const badges = agentBadges(frames, current, measure);
      const tags = frames.map((frame) => {
        const badge = badges.get(frame.look.agentId)!;
        const markers = agentStatusMarkers(frame, current, badge).map((marker) => marker.bounds);
        return [{ x: badge.x - badge.width / 2, y: badge.y, width: badge.width, height: BADGE_HEIGHT }, ...markers];
      });

      for (const [index, tag] of tags.entries()) {
        for (const other of tags.slice(index + 1)) {
          expect(tag.some((first) => other.some((second) => overlaps(first, second)))).toBe(false);
        }
        expect(tag.every((rect) => rect.x >= 0 && rect.x + rect.width <= 480)).toBe(true);
      }
      expect([...badges.values()].every((badge) => badge.text.endsWith(' · Terra'))).toBe(true);
    }
  });

  it('shortens a long name before it drops the model', () => {
    expect(fitBadgeText('Build Error Resolver', 'Terra', 100, measure).text).toBe('Build Err… · Terra');
    expect(fitBadgeText('Build Error Resolver', 'Terra', 10, measure).text).toBe('Terra');
  });
});

describe('status markers', () => {
  it('sit a fixed gap right of the badge on the same vertical center', () => {
    const current = state(3, 0.4);
    const frames = framesFor(current);
    const badges = agentBadges(frames, current, measure);
    for (const frame of frames) {
      const badge = badges.get(frame.look.agentId)!;
      const first = agentStatusMarkers(frame, current, badge)[0]!.bounds;

      expect(first.x - (badge.x + badge.width / 2)).toBe(STATUS_BADGE_GAP);
      expect(first.y + first.height / 2).toBe(badge.y + BADGE_HEIGHT / 2);
    }
  });

  it('keeps a dormant dot in a narrow slot so the working marker stays close to the badge', () => {
    const current = state(3, 0);
    const frames = framesFor(current);
    const badge = agentBadges(frames, current, measure).get('agent-0')!;
    const [dormant, working] = agentStatusMarkers(frames[0]!, current, badge);

    expect(dormant!.possession).toBe('dormant');
    expect(dormant!.bounds.width).toBe(5);
    expect(working!.status).toBe('working');
    expect(working!.bounds.x).toBe(dormant!.bounds.x + 5 + 2);
    expect(working!.bounds.y).toBe(dormant!.bounds.y);
  });

  it('center over the head at badge height when the agent has no badge', () => {
    const current = state(3, 0.4, false);
    const frames = framesFor(current);
    expect(agentBadges(frames, current, measure).size).toBe(0);
    for (const frame of frames) {
      const [marker] = agentStatusMarkers(frame, current, null);

      expect(marker!.bounds.x + marker!.bounds.width / 2).toBeCloseTo(frame.head.x, 10);
      expect(marker!.bounds.y + marker!.bounds.height / 2).toBe(frame.head.y - 8 + BADGE_HEIGHT / 2);
    }
  });
});
