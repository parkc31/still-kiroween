import { describe, expect, it } from 'vitest';
import type { AgentInfo, SceneState } from '../../src/contracts';
import { agentFrames, coverage } from '../../src/scene/actorLayer';
import { CELL_FULL, CELL_NONE, type FieldResult } from '../../src/scene/field';
import { computeLayout } from '../../src/scene/layout';

function agents(count: number): AgentInfo[] {
  return Array.from({ length: count }, (_, index) => ({ id: `agent-${index}`, displayName: `Agent ${index}`, resources: [], isDefault: false }));
}

function field(fill: number): FieldResult {
  return { cells: new Uint8Array(120 * 75).fill(fill), columns: 120, rows: 75, cellSize: 4, ratio: 0 };
}

function sceneState(count: number, reducedMotion = false): SceneState {
  return { agents: agents(count), runtimes: [], ghosts: [], hauntings: [], exorcised: [], selectedGhostId: null, reducedMotion };
}

describe('agent frames', () => {
  it('measures how much of a character box the rot covers', () => {
    const area = { x: 40, y: 40, width: 40, height: 40 };
    expect(coverage(field(CELL_NONE), area)).toBe(0);
    expect(coverage(field(CELL_FULL), area)).toBe(1);
  });

  it('places each character at its seat, scaled down in the back row', () => {
    const state = sceneState(6, true);
    const layout = computeLayout(state.agents, []);
    const frames = agentFrames({ placements: layout.agents, state, actors: [], field: field(CELL_NONE), timeMs: 500, pokes: [] });
    expect(frames).toHaveLength(6);
    for (const frame of frames) {
      expect(frame.x).toBeCloseTo(frame.placement.seat.x, 10);
      expect(frame.y).toBeCloseTo(frame.placement.seat.y, 10);
      expect(frame.sx).toBeCloseTo(frame.placement.scale, 10);
    }
    expect(frames[0]!.sx).toBeLessThan(frames[5]!.sx);
  });

  it('squashes only the poked character, and only while the poke lasts', () => {
    const state = sceneState(2);
    const layout = computeLayout(state.agents, []);
    const inputs = { placements: layout.agents, state, actors: [], field: field(CELL_NONE), pokes: [{ agentId: 'agent-1', startedAtMs: 1_000 }] };
    const during = agentFrames({ ...inputs, timeMs: 1_040 });
    const rest = agentFrames({ ...inputs, pokes: [], timeMs: 1_040 });
    expect(during[1]!.sy).toBeLessThan(rest[1]!.sy);
    expect(during[0]!.sy).toBeCloseTo(rest[0]!.sy, 10);
    expect(agentFrames({ ...inputs, timeMs: 5_000 })[1]!.sy).toBeCloseTo(agentFrames({ ...inputs, pokes: [], timeMs: 5_000 })[1]!.sy, 10);
  });

  it('shivers a character covered by rot and keeps a clean one steady', () => {
    const state = sceneState(1);
    const layout = computeLayout(state.agents, []);
    const clean = agentFrames({ placements: layout.agents, state, actors: [], field: field(CELL_NONE), timeMs: 520, pokes: [] })[0]!;
    const rotten = agentFrames({ placements: layout.agents, state, actors: [], field: field(CELL_FULL), timeMs: 520, pokes: [] })[0]!;
    expect(clean.x).toBeCloseTo(layout.agents[0]!.seat.x, 10);
    expect(rotten.haunted).toBe(1);
    expect(rotten.x).not.toBeCloseTo(layout.agents[0]!.seat.x, 3);
  });
});
