import type {
  AgentInfo,
  AgentRuntime,
  Ghost,
  Haunting,
  SceneState,
} from '../contracts';

const AGENTS: readonly AgentInfo[] = [
  { id: 'kiro', displayName: 'Kiro', resources: [], isDefault: true },
  { id: 'scene-dev', displayName: 'Scene Dev', resources: [], isDefault: false },
];

const RUNTIMES: readonly AgentRuntime[] = [
  { agentId: 'kiro', run: null },
  {
    agentId: 'scene-dev',
    run: {
      runId: 'demo-scene',
      spec: 'haunted-room',
      agent: 'scene-dev',
      model: 'GPT-5.6 Sol',
      state: 'working',
      task: 'Render the haunted room',
      iteration: 1,
      tasksDone: 6,
      tasksTotal: 9,
      startedAt: '2026-11-28T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
    },
  },
];

const GHOST: Ghost = {
  id: 'demo-dead-path',
  ruleFile: '.kiro/steering/code-style.md',
  kind: 'possessing',
  evidence: [{
    code: 'dead-path',
    message: 'This rule points to a missing file.',
    excerpt: '`missing.md`',
  }],
  maxStage: 'scary',
  possesses: ['scene-dev'],
  since: '2026-10-01',
};

function haunting(spread: number, final = false): Haunting {
  return {
    ghostId: GHOST.id,
    stage: spread >= 0.3 ? 'scary' : spread > 0 ? 'suspicious' : 'cute',
    daysNeglected: 30,
    spread,
    final,
  };
}

function sceneState(ghosts: readonly Ghost[], hauntings: readonly Haunting[]): SceneState {
  return {
    agents: [...AGENTS],
    runtimes: [...RUNTIMES],
    ghosts: [...ghosts],
    hauntings: [...hauntings],
    exorcised: [],
    selectedGhostId: ghosts[0]?.id ?? null,
    reducedMotion: false,
  };
}

/** Development fixtures covering an intact office through final-stage rot. */
export const demoStates: readonly SceneState[] = [
  sceneState([], []),
  sceneState([GHOST], [haunting(0.08)]),
  sceneState([GHOST], [haunting(0.55)]),
  sceneState([GHOST], [haunting(1, true)]),
];
