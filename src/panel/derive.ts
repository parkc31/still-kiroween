import type { AgentInfo, Ghost, Haunting, HauntingAtFn, RunStatus, Stage } from '../contracts';
import type { PanelState } from './state';

export interface DerivedGhost {
  ghost: Ghost;
  haunting: Haunting;
}

export interface DerivedAgent {
  agent: AgentInfo;
  run: RunStatus | null;
  notDirectlyAffected: boolean;
}

export interface PanelDerived {
  today: string | null;
  ghosts: readonly DerivedGhost[];
  agents: readonly DerivedAgent[];
  selectedGhost: DerivedGhost | null;
  hauntedPercent: number;
  isFinalStage: boolean;
  isClear: boolean;
}

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const STAGE_RANK: Readonly<Record<Stage, number>> = {
  cute: 0,
  suspicious: 1,
  scary: 2,
};

export function derivePanel(state: PanelState, hauntingAt: HauntingAtFn): PanelDerived {
  if (state.scan === null || state.today === null) return emptyDerived();

  const today = addDays(state.today, state.rotOffsetDays);
  const ghosts = deriveGhosts(state, today, hauntingAt);
  const isFinalStage = ghosts.some(({ haunting }) => haunting.final);
  const agents = state.scan.agents.map((agent) => deriveAgent(agent, state.runs, ghosts, isFinalStage));
  const selectedGhost = ghosts.find(({ ghost }) => ghost.id === state.selectedGhostId) ?? null;

  return {
    today,
    ghosts,
    agents,
    selectedGhost,
    hauntedPercent: highestHauntingPercent(ghosts),
    isFinalStage,
    isClear: ghosts.length === 0,
  };
}

export function addDays(date: string, offsetDays: number): string {
  const time = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(time) || !Number.isFinite(offsetDays)) return date;

  const offset = Math.max(0, Math.floor(offsetDays));
  return new Date(time + offset * DAY_IN_MILLISECONDS).toISOString().slice(0, 10);
}

function emptyDerived(): PanelDerived {
  return {
    today: null,
    ghosts: [],
    agents: [],
    selectedGhost: null,
    hauntedPercent: 0,
    isFinalStage: false,
    isClear: true,
  };
}

function deriveGhosts(state: PanelState, today: string, hauntingAt: HauntingAtFn): readonly DerivedGhost[] {
  const exorcised = new Set(state.exorcisedGhostIds);
  const rows = state.scan?.ghosts
    .filter((ghost) => !exorcised.has(ghost.id))
    .map((ghost) => ({ ghost, haunting: hauntingAt(ghost, today) })) ?? [];

  return [...rows].sort(compareGhosts);
}

function compareGhosts(left: DerivedGhost, right: DerivedGhost): number {
  const stageDifference = STAGE_RANK[right.haunting.stage] - STAGE_RANK[left.haunting.stage];
  if (stageDifference !== 0) return stageDifference;

  const fileDifference = left.ghost.ruleFile.localeCompare(right.ghost.ruleFile);
  if (fileDifference !== 0) return fileDifference;
  return left.ghost.id.localeCompare(right.ghost.id);
}

function deriveAgent(
  agent: AgentInfo,
  runs: readonly RunStatus[],
  ghosts: readonly DerivedGhost[],
  isFinalStage: boolean,
): DerivedAgent {
  const directlyAffected = ghosts.some(({ ghost }) => ghost.possesses.includes(agent.id));

  return {
    agent,
    run: runs.find((run) => run.agent === agent.id) ?? null,
    notDirectlyAffected: isFinalStage && !directlyAffected,
  };
}

function highestHauntingPercent(ghosts: readonly DerivedGhost[]): number {
  const highestSpread = ghosts.reduce(
    (highest, { haunting }) => Math.max(highest, haunting.spread),
    0,
  );
  return Math.round(Math.max(0, Math.min(1, highestSpread)) * 100);
}
