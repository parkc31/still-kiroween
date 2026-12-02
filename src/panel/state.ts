import type { RepoSnapshot, RunStatus, ScanResult } from '../contracts';

export interface PanelState {
  sampleId: string | null;
  snapshot: RepoSnapshot | null;
  scan: ScanResult | null;
  today: string | null;
  runs: readonly RunStatus[];
  rotOffsetDays: number;
  selectedGhostId: string | null;
  exorcisedGhostIds: readonly string[];
  exorcismHistory: readonly string[];
}

export type PanelAction =
  | { type: 'selectSample'; sampleId: string }
  | { type: 'setRuns'; runs: readonly RunStatus[] }
  | { type: 'setScan'; snapshot: RepoSnapshot; result: ScanResult; today: string }
  | { type: 'rotTick'; offsetDays: number }
  | { type: 'resetRot' }
  | { type: 'select'; ghostId: string | null }
  | { type: 'exorcise'; ghostId: string }
  | { type: 'undo' };

export function createInitialPanelState(): PanelState {
  return {
    sampleId: null,
    snapshot: null,
    scan: null,
    today: null,
    runs: [],
    rotOffsetDays: 0,
    selectedGhostId: null,
    exorcisedGhostIds: [],
    exorcismHistory: [],
  };
}

export function reducePanelState(state: PanelState, action: PanelAction): PanelState {
  switch (action.type) {
    case 'selectSample':
      return selectSample(action.sampleId);
    case 'setRuns':
      return { ...state, runs: action.runs.map(copyRun) };
    case 'setScan':
      return setScan(state, action);
    case 'rotTick':
      return setRotOffset(state, action.offsetDays);
    case 'resetRot':
      return state.rotOffsetDays === 0 ? state : { ...state, rotOffsetDays: 0 };
    case 'select':
      return selectGhost(state, action.ghostId);
    case 'exorcise':
      return exorciseGhost(state, action.ghostId);
    case 'undo':
      return undoExorcism(state);
  }
}

function selectSample(sampleId: string): PanelState {
  return { ...createInitialPanelState(), sampleId };
}

function setScan(
  state: PanelState,
  action: Extract<PanelAction, { type: 'setScan' }>,
): PanelState {
  return {
    ...state,
    snapshot: copySnapshot(action.snapshot),
    scan: copyScanResult(action.result),
    today: action.today,
    rotOffsetDays: 0,
    selectedGhostId: null,
    exorcisedGhostIds: [],
    exorcismHistory: [],
  };
}

function setRotOffset(state: PanelState, offsetDays: number): PanelState {
  const nextOffset = Number.isFinite(offsetDays) ? Math.max(0, Math.floor(offsetDays)) : state.rotOffsetDays;
  if (nextOffset <= state.rotOffsetDays) return state;

  return { ...state, rotOffsetDays: nextOffset };
}

function selectGhost(state: PanelState, ghostId: string | null): PanelState {
  if (ghostId !== null && !isVisibleGhost(state, ghostId)) return state;
  if (state.selectedGhostId === ghostId) return state;

  return { ...state, selectedGhostId: ghostId };
}

function exorciseGhost(state: PanelState, ghostId: string): PanelState {
  if (!isVisibleGhost(state, ghostId)) return state;

  return {
    ...state,
    selectedGhostId: state.selectedGhostId === ghostId ? null : state.selectedGhostId,
    exorcisedGhostIds: [...state.exorcisedGhostIds, ghostId],
    exorcismHistory: [...state.exorcismHistory, ghostId],
  };
}

function undoExorcism(state: PanelState): PanelState {
  const ghostId = state.exorcismHistory.at(-1);
  if (ghostId === undefined) return state;

  return {
    ...state,
    exorcisedGhostIds: state.exorcisedGhostIds.filter((id) => id !== ghostId),
    exorcismHistory: state.exorcismHistory.slice(0, -1),
  };
}

function isVisibleGhost(state: PanelState, ghostId: string): boolean {
  const exists = state.scan?.ghosts.some((ghost) => ghost.id === ghostId) ?? false;
  return exists && !state.exorcisedGhostIds.includes(ghostId);
}

function copySnapshot(snapshot: RepoSnapshot): RepoSnapshot {
  return {
    ...snapshot,
    files: [...snapshot.files],
    contents: { ...snapshot.contents },
    lastModified: { ...snapshot.lastModified },
  };
}

function copyScanResult(result: ScanResult): ScanResult {
  return {
    ...result,
    agents: result.agents.map((agent) => ({ ...agent, resources: [...agent.resources] })),
    ghosts: result.ghosts.map((ghost) => ({
      ...ghost,
      evidence: ghost.evidence.map((evidence) => ({ ...evidence })),
      possesses: [...ghost.possesses],
    })),
    healthyRules: [...result.healthyRules],
  };
}

function copyRun(run: RunStatus): RunStatus {
  return { ...run };
}
