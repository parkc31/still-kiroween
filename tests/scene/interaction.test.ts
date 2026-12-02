import { describe, expect, it } from 'vitest';
import type { Ghost, SceneState } from '../../src/contracts';
import { bubbleLines, hitTarget, sameTarget } from '../../src/scene/interaction';
import { computeLayout } from '../../src/scene/layout';

function ghost(id: string, ruleFile: string, possesses: string[], kind: Ghost['kind'] = 'possessing'): Ghost {
  return { id, ruleFile, kind, evidence: [], maxStage: 'scary', possesses, since: '2026-10-01' };
}

const state: SceneState = {
  agents: [
    { id: 'api-dev', displayName: 'API Dev', resources: [], isDefault: false },
    { id: 'tester', displayName: 'Tester', resources: [], isDefault: false },
  ],
  runtimes: [],
  ghosts: [
    ghost('g1', '.kiro/steering/code-style.md', ['api-dev']),
    ghost('g2', '.kiro/steering/api-style.md', ['api-dev']),
    ghost('g3', '.kiro/hooks/security-review.kiro.hook', [], 'zombie'),
  ],
  hauntings: [
    { ghostId: 'g1', daysNeglected: 60, spread: 1, stage: 'scary', final: true },
    { ghostId: 'g3', daysNeglected: 30, spread: 0.4, stage: 'suspicious', final: false },
  ],
  exorcised: [],
  selectedGhostId: null,
  reducedMotion: false,
};

describe('scene hover targets', () => {
  it('finds characters by their body box and props by their wall bounds', () => {
    const layout = computeLayout(state.agents, state.ghosts);
    const agent = layout.agents[1]!;
    const prop = layout.props[0]!;
    expect(hitTarget(layout, { x: agent.seat.x, y: agent.seat.y - 10 })).toEqual({ kind: 'agent', id: 'tester' });
    expect(hitTarget(layout, prop.anchor)).toEqual({ kind: 'prop', id: prop.ghostId });
    expect(hitTarget(layout, { x: 240, y: 150 })).toBeNull();
  });

  it('compares targets by kind and id', () => {
    expect(sameTarget({ kind: 'agent', id: 'a' }, { kind: 'agent', id: 'a' })).toBe(true);
    expect(sameTarget({ kind: 'agent', id: 'a' }, { kind: 'prop', id: 'a' })).toBe(false);
    expect(sameTarget(null, null)).toBe(true);
  });
});

describe('hover bubble text', () => {
  it('names the rules that possess an agent, and says so plainly when none do', () => {
    expect(bubbleLines({ kind: 'agent', id: 'api-dev' }, state)).toEqual(['API Dev', 'Possessed by code-style.md +1']);
    expect(bubbleLines({ kind: 'agent', id: 'tester' }, state)).toEqual(['Tester', 'Not directly affected']);
  });

  it('describes a rule prop by its file, stage, and ghost kind', () => {
    expect(bubbleLines({ kind: 'prop', id: 'g3' }, state)).toEqual(['security-review.kiro.hook', 'Suspicious · zombie']);
  });

  it('shows nothing for targets that are no longer in the scene', () => {
    expect(bubbleLines({ kind: 'agent', id: 'gone' }, state)).toBeNull();
    expect(bubbleLines({ kind: 'prop', id: 'gone' }, state)).toBeNull();
  });
});
