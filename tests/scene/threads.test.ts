import { expect, it, vi } from 'vitest';
import type { Ghost, SceneState } from '../../src/contracts';
import { agentFrames } from '../../src/scene/actorLayer';
import { seatedActor } from '../../src/scene/actors';
import type { FieldResult } from '../../src/scene/field';
import { computeLayout } from '../../src/scene/layout';
import { drawPossessionThreads, possessionThreads } from '../../src/scene/threads';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

const agents = [
  { id: 'kiro', displayName: 'Kiro', resources: [], isDefault: true },
  { id: 'api', displayName: 'API', resources: [], isDefault: false },
  { id: 'tester', displayName: 'Tester', resources: [], isDefault: false },
  { id: 'healthy', displayName: 'Healthy', resources: [], isDefault: false },
];

function ghost(id: string, ruleFile: string, possesses: readonly string[]): Ghost {
  return {
    id,
    ruleFile,
    kind: id === 'legacy' ? 'zombie' : 'possessing',
    evidence: [{ code: id === 'legacy' ? 'legacy-agent' : 'dead-path', message: id, excerpt: id }],
    maxStage: 'scary',
    possesses: [...possesses],
    since: '2026-10-01',
  };
}

function fixture(selectedGhostId: string | null = null): {
  state: SceneState;
  layout: ReturnType<typeof computeLayout>;
  frames: ReturnType<typeof agentFrames>;
} {
  const ghosts = [
    ghost('dead', '.kiro/steering/dead.md', ['kiro', 'api', 'tester']),
    ghost('legacy', '.kiro/agents/tester.json', ['tester']),
  ];
  const state: SceneState = {
    agents,
    runtimes: agents.map((agent) => ({ agentId: agent.id, run: null })),
    ghosts,
    hauntings: ghosts.map((entry) => ({ ghostId: entry.id, stage: 'scary', daysNeglected: 60, spread: 0.75, final: false })),
    exorcised: [],
    selectedGhostId,
    reducedMotion: true,
  };
  const layout = computeLayout(agents, ghosts);
  const field: FieldResult = { cells: new Uint8Array(120 * 75), columns: 120, rows: 75, cellSize: 4, ratio: 0 };
  const frames = agentFrames({
    placements: layout.agents,
    props: layout.props,
    state,
    actors: agents.map((agent) => seatedActor(agent.id)),
    field,
    timeMs: 0,
    pokes: [],
  });
  return { state, layout, frames };
}

it('routes one curved thread per possessed agent and none to healthy agents', () => {
  const { state, layout, frames } = fixture();
  const threads = possessionThreads(layout, frames, state, null);

  expect(threads.map((thread) => thread.agentId)).toEqual(['kiro', 'api', 'tester']);
  expect(threads.map((thread) => thread.ghostId)).toEqual(['dead', 'dead', 'dead']);
  expect(new Set(threads.map((thread) => thread.agentId)).size).toBe(threads.length);
  expect(new Set(threads.map((thread) => thread.railY)).size).toBe(1);
  expect(threads.every((thread) => thread.from.y < thread.railY && thread.railY < thread.to.y)).toBe(true);
});

it('emphasizes only the selected or hovered ghost thread', () => {
  const { state, layout, frames } = fixture();
  const hovered = possessionThreads(layout, frames, state, {
    target: { kind: 'prop', id: 'legacy' },
    sinceMs: 0,
  });

  expect(hovered.filter((thread) => thread.emphasized).map((thread) => thread.agentId)).toEqual(['tester']);
  expect(hovered.filter((thread) => !thread.emphasized)).toHaveLength(2);
});

it('draws regular threads thinner and fainter than emphasized threads', () => {
  const ctx = {
    save: vi.fn(), restore: vi.fn(), setLineDash: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(),
    lineTo: vi.fn(), bezierCurveTo: vi.fn(), stroke: vi.fn(), strokeStyle: '', globalAlpha: 1, lineWidth: 1,
  } as unknown as CanvasRenderingContext2D;
  const { state, layout, frames } = fixture();
  const regular = possessionThreads(layout, frames, state, null)[0]!;
  const emphasized = { ...regular, emphasized: true };
  const alphas: number[] = [];
  const widths: number[] = [];
  Object.defineProperty(ctx, 'globalAlpha', { set: (value: number) => alphas.push(value), get: () => alphas.at(-1) ?? 1 });
  Object.defineProperty(ctx, 'lineWidth', { set: (value: number) => widths.push(value), get: () => widths.at(-1) ?? 1 });

  drawPossessionThreads(ctx, [regular, emphasized], placeholderSkin);

  expect(widths).toEqual([0.55, 0.9]);
  expect(alphas[0]).toBeLessThan(alphas[1]!);
  expect(ctx.bezierCurveTo).toHaveBeenCalledTimes(6);
});
