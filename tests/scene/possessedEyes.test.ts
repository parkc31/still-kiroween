import { describe, expect, it } from 'vitest';
import type { AgentInfo, AgentLook, Ghost, Haunting, SceneState, Skin } from '../../src/contracts';
import { agentFrames } from '../../src/scene/actorLayer';
import { CELL_DITHER, CELL_FULL, CELL_NONE, type FieldResult } from '../../src/scene/field';
import { computeLayout, type Rect } from '../../src/scene/layout';
import {
  POSSESSED_EYE_COLOR,
  POSSESSED_EYE_CORE_COLOR,
  drawPossessedEyeLayer,
  eyeFieldCoverage,
  possessedEyeAppearance,
  possessedEyeBrightness,
  type PossessedEyeAppearance,
} from '../../src/scene/possessedEyes';
import { placeholderSkin } from '../../src/scene/skins/placeholder';
import { drawPossessedElfEyes } from '../../src/scene/skins/clay-image/agent';
import type { ImageLibrary } from '../../src/scene/skins/clay-image/library';
import { elfEyePoints } from '../../src/scene/skins/clay-image/elves';

const AGENTS: readonly AgentInfo[] = [
  { id: 'possessed', displayName: 'Possessed', resources: [], isDefault: false },
  { id: 'healthy', displayName: 'Healthy', resources: [], isDefault: false },
];

function ghost(id: string, stage: Ghost['maxStage'] = 'scary'): Ghost {
  return {
    id,
    ruleFile: `.kiro/steering/${id}.md`,
    kind: 'possessing',
    evidence: [],
    maxStage: stage,
    possesses: ['possessed'],
    since: '2026-10-01',
  };
}

function haunting(ghostId: string, stage: Haunting['stage'], spread: number, final = false): Haunting {
  return { ghostId, stage, spread, final, daysNeglected: 60 };
}

function state(ghosts: readonly Ghost[], hauntings: readonly Haunting[]): SceneState {
  return {
    agents: [...AGENTS],
    runtimes: [],
    ghosts: [...ghosts],
    hauntings: [...hauntings],
    exorcised: [],
    selectedGhostId: null,
    reducedMotion: false,
  };
}

const EYES = [{ x: 100, y: 48 }, { x: 108, y: 48 }] as const;

/** A 4 px field that is CELL_NONE except for `fill` in the cells overlapping `rect`. */
function fieldWith(fill: number, rect: Rect): FieldResult {
  const columns = 120;
  const cells = new Uint8Array(columns * 75);
  for (let row = Math.floor(rect.y / 4); row < Math.ceil((rect.y + rect.height) / 4); row += 1) {
    for (let column = Math.floor(rect.x / 4); column < Math.ceil((rect.x + rect.width) / 4); column += 1) {
      cells[row * columns + column] = fill;
    }
  }
  return { cells, columns, rows: 75, cellSize: 4, ratio: 0 };
}

function sampledBrightness(appearance: PossessedEyeAppearance, reducedMotion: boolean): readonly number[] {
  return Array.from({ length: 601 }, (_, frame) => possessedEyeBrightness(appearance, frame * (1000 / 60), reducedMotion));
}

describe('possessed eye state', () => {
  it('shows no red eyes at zero haunt', () => {
    const scene = state([ghost('g')], [haunting('g', 'cute', 0)]);
    expect(possessedEyeAppearance('possessed', scene, 0).level).toBe('none');
    expect(possessedEyeAppearance('healthy', scene, 0).level).toBe('none');
  });

  it('shows final-stage eyes only on directly possessed agents', () => {
    const scene = state([ghost('g')], [haunting('g', 'scary', 1, true)]);
    expect(possessedEyeAppearance('possessed', scene, 1)).toEqual({ level: 'scary', alpha: 1, glowRadius: 5 });
    expect(possessedEyeAppearance('healthy', scene, 1)).toEqual({ level: 'none', alpha: 0, glowRadius: 0 });
  });

  it('keeps a possessed agent dark-eyed while the field has not reached its eyes', () => {
    const scene = state([ghost('g')], [haunting('g', 'scary', 0.6)]);
    const bodyOnly = fieldWith(CELL_FULL, { x: 0, y: 60, width: 480, height: 240 });
    expect(eyeFieldCoverage(bodyOnly, EYES)).toBe(0);
    expect(possessedEyeAppearance('possessed', scene, eyeFieldCoverage(bodyOnly, EYES)).level).toBe('none');
  });

  it('ignores the phase-dependent dither fringe at the wave front', () => {
    const scene = state([ghost('g')], [haunting('g', 'scary', 0.6)]);
    const fringe = fieldWith(CELL_DITHER, { x: 0, y: 0, width: 480, height: 300 });
    expect(possessedEyeAppearance('possessed', scene, eyeFieldCoverage(fringe, EYES)).level).toBe('none');
  });

  it('lights a possessed agent once its eyes sit in fully haunted cells', () => {
    const scene = state([ghost('g')], [haunting('g', 'suspicious', 0.2)]);
    const covered = fieldWith(CELL_FULL, { x: 0, y: 0, width: 480, height: 300 });
    const partial = fieldWith(CELL_FULL, { x: 100, y: 48, width: 12, height: 4 });
    expect(possessedEyeAppearance('possessed', scene, eyeFieldCoverage(covered, EYES))).toEqual({ level: 'scary', alpha: 1, glowRadius: 5 });
    const dimmer = possessedEyeAppearance('possessed', scene, eyeFieldCoverage(partial, EYES));
    expect(dimmer.level).toBe('suspicious');
    expect(dimmer.alpha).toBeGreaterThanOrEqual(0.5);
    expect(dimmer.alpha).toBeLessThan(1);
  });

  it('never lights a healthy agent before the final stage, even under a covering field', () => {
    const scene = state([ghost('g')], [haunting('g', 'scary', 0.8)]);
    const covered = fieldWith(CELL_FULL, { x: 0, y: 0, width: 480, height: 300 });
    expect(possessedEyeAppearance('healthy', scene, eyeFieldCoverage(covered, EYES)).level).toBe('none');
  });

  it('returns the same appearance for the same field and eyes', () => {
    const scene = state([ghost('g')], [haunting('g', 'scary', 0.6)]);
    const partial = fieldWith(CELL_FULL, { x: 100, y: 48, width: 12, height: 4 });
    const first = possessedEyeAppearance('possessed', scene, eyeFieldCoverage(partial, EYES));
    const second = possessedEyeAppearance('possessed', scene, eyeFieldCoverage(partial, EYES));
    expect(second).toEqual(first);
    expect(eyeFieldCoverage(partial, [])).toBe(0);
  });

  it('draws eyes only for possessed frames whose eyes the field covers', () => {
    const scene = state([ghost('g')], [haunting('g', 'scary', 0.6)]);
    const layout = computeLayout(scene.agents, scene.ghosts);
    const drawn: string[] = [];
    const skin = {
      ...placeholderSkin,
      measureAgent: () => ({ bounds: { x: -8, y: -30, width: 16, height: 30 }, head: { x: 0, y: -30 }, eyes: [{ x: -2, y: -24 }, { x: 2, y: -24 }] }),
      drawPossessedEyes: (_c: unknown, look: AgentLook) => { drawn.push(look.agentId); },
    } as Skin;
    const frames = agentFrames({ placements: layout.agents, state: { ...scene, reducedMotion: true }, actors: [], field: fieldWith(CELL_NONE, { x: 0, y: 0, width: 0, height: 0 }), timeMs: 0, pokes: [], skin });
    const ctx = { save: () => undefined, restore: () => undefined, translate: () => undefined, scale: () => undefined, filter: 'none' };
    const context = { ctx: ctx as unknown as CanvasRenderingContext2D, t: 0, reducedMotion: true };

    drawPossessedEyeLayer(context, frames, scene, skin, fieldWith(CELL_NONE, { x: 0, y: 0, width: 0, height: 0 }));
    expect(drawn).toEqual([]);
    drawPossessedEyeLayer(context, frames, scene, skin, fieldWith(CELL_FULL, { x: 0, y: 0, width: 480, height: 300 }));
    expect(drawn).toEqual(['possessed']);
  });

  it('keeps brightness deterministic and static across continuous frames', () => {
    const scene = state([ghost('g')], [haunting('g', 'scary', 1, true)]);
    const appearance = possessedEyeAppearance('possessed', scene, 1);
    const moving = sampledBrightness(appearance, false);
    const reduced = sampledBrightness(appearance, true);
    expect(new Set(moving)).toEqual(new Set([1]));
    expect(reduced).toEqual(moving);
    expect(possessedEyeBrightness(appearance, 4_500, false)).toBe(possessedEyeBrightness(appearance, 4_500, false));
  });

  it('defines two in-bounds face points for every elf and pose', () => {
    const elves = Array.from({ length: 8 }, (_, index) => ({ model: null, index }));
    const poses = ['seated', 'working', 'celebrate', 'blocked', 'waiting'] as const;
    for (const elf of elves) {
      for (const pose of poses) {
        const points = elfEyePoints({ agentId: 'a', displayName: 'A', ...elf }, pose);
        expect(points).toHaveLength(2);
        expect(points.every(({ x, y }) => x > 0 && x < 256 && y > 0 && y < 384)).toBe(true);
        expect(points[0].x).toBeLessThan(points[1].x);
      }
    }
  });

  it('draws two large accent eyes with bright cores and a static scary glow', () => {
    const arcs: number[][] = [];
    const fillStyles: unknown[] = [];
    const shadowBlurs: number[] = [];
    let fillStyle: unknown = '';
    let shadowBlur = 0;
    const ctx = {
      globalAlpha: 1,
      shadowColor: '',
      save: () => undefined,
      restore: () => undefined,
      beginPath: () => undefined,
      arc: (...args: number[]) => arcs.push(args),
      fill: () => undefined,
    };
    Object.defineProperty(ctx, 'fillStyle', {
      get: () => fillStyle,
      set: (value: unknown) => {
        fillStyle = value;
        fillStyles.push(value);
      },
    });
    Object.defineProperty(ctx, 'shadowBlur', {
      get: () => shadowBlur,
      set: (value: number) => {
        shadowBlur = value;
        shadowBlurs.push(value);
      },
    });
    const library: ImageLibrary = { get: () => ({}) as CanvasImageSource };
    const drawn = drawPossessedElfEyes(
      { ctx: ctx as unknown as CanvasRenderingContext2D, t: 500, reducedMotion: false },
      library,
      { agentId: 'a', displayName: 'A', model: 'GPT-5.6 Sol', index: 0 },
      0,
      0,
      'working',
      0,
      { level: 'scary', alpha: 1, glowRadius: 5 },
    );

    expect(drawn).toBe(true);
    expect(arcs).toHaveLength(4);
    expect(arcs.slice(0, 2).every(([, , radius]) => radius === 2.35)).toBe(true);
    expect(arcs.slice(2).every(([, , radius]) => radius === 0.7)).toBe(true);
    expect(arcs.slice(0, 2).map(([x, y]) => [x, y])).toEqual(arcs.slice(2).map(([x, y]) => [x, y]));
    expect(fillStyles).toEqual([POSSESSED_EYE_COLOR, POSSESSED_EYE_CORE_COLOR]);
    expect(ctx.shadowColor).toBe(POSSESSED_EYE_CORE_COLOR);
    expect(shadowBlurs).toEqual([5, 0]);
  });
});
