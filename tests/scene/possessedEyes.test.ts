import { describe, expect, it } from 'vitest';
import type { AgentInfo, Ghost, Haunting, SceneState } from '../../src/contracts';
import {
  POSSESSED_EYE_COLOR,
  POSSESSED_EYE_CORE_COLOR,
  possessedEyeAppearance,
  possessedEyeBrightness,
  type PossessedEyeAppearance,
} from '../../src/scene/possessedEyes';
import { drawPossessedMascotEyes } from '../../src/scene/skins/clay-image/agent';
import type { ImageLibrary } from '../../src/scene/skins/clay-image/library';
import { mascotEyePoints } from '../../src/scene/skins/clay-image/mascots';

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

  it('uses the highest possessing stage and promotes covered faces to scary', () => {
    const scene = state(
      [ghost('cute'), ghost('suspicious')],
      [haunting('cute', 'cute', 0), haunting('suspicious', 'suspicious', 0.2)],
    );
    expect(possessedEyeAppearance('possessed', scene, 0)).toEqual({ level: 'suspicious', alpha: 0.28, glowRadius: 2.5 });
    expect(possessedEyeAppearance('possessed', scene, 0.01).level).toBe('scary');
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

  it('defines two in-bounds face points for every mascot and pose', () => {
    const families = [
      { model: 'GPT-5.6 Sol', index: 0 },
      { model: 'Claude Opus', index: 1 },
      { model: 'Grok 4', index: 2 },
    ] as const;
    const poses = ['seated', 'working', 'celebrate', 'blocked', 'waiting'] as const;
    for (const family of families) {
      for (const pose of poses) {
        const points = mascotEyePoints({ agentId: 'a', displayName: 'A', ...family }, pose);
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
    const drawn = drawPossessedMascotEyes(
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
