import type { AgentInfo, SceneState } from '../contracts';
import type { PanelDerived } from './derive';

/** Adapts immutable panel state to the Canvas scene contract. */
export function toSceneState(
  agents: readonly AgentInfo[],
  derived: PanelDerived,
  exorcised: readonly string[],
  reducedMotion: boolean,
): SceneState {
  return {
    agents: [...agents],
    runtimes: derived.agents.map(({ agent, run }) => ({ agentId: agent.id, run })),
    ghosts: derived.ghosts.map(({ ghost }) => ghost),
    hauntings: derived.ghosts.map(({ haunting }) => haunting),
    exorcised: [...exorcised],
    selectedGhostId: derived.selectedGhost?.ghost.id ?? null,
    reducedMotion,
  };
}
