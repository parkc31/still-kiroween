import type {
  AgentInfo,
  Evidence,
  Ghost,
  HostToPanel,
  PanelToHost,
  RepoSnapshot,
  RunStatus,
  ScanResult,
} from '../contracts';

export type PanelMode = 'host' | 'web';

export interface VsCodeApi {
  postMessage(message: PanelToHost): void;
}

export type HostPostResult =
  | { ok: true }
  | { ok: false; error: 'Unable to send message to the extension host.' };

export interface HostBridge {
  ready(): HostPostResult;
  openRule(ghostId: string): HostPostResult;
  exorcise(ghostId: string): HostPostResult;
  receive(payload: unknown): HostToPanel | null;
}

const EVIDENCE_CODES = new Set(['dead-path', 'legacy-hook', 'legacy-agent', 'zero-match', 'broken-hook']);
const GHOST_KINDS = new Set(['possessing', 'zombie', 'wandering']);
const STAGES = new Set(['cute', 'suspicious', 'scary']);
const RUN_STATES = new Set(['working', 'done', 'blocked', 'waiting', 'idle', 'stopped']);
const SOURCES = new Set(['sample', 'workspace', 'local']);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Detects whether the panel runs in a Kiro/VS Code webview. */
export function detectPanelMode(acquire: unknown = globalAcquireVsCodeApi()): PanelMode {
  return acquireVsCodeApi(acquire) === null ? 'web' : 'host';
}

/** Safely obtains the narrowly scoped webview API, if the host injected one. */
export function acquireVsCodeApi(acquire: unknown = globalAcquireVsCodeApi()): VsCodeApi | null {
  if (typeof acquire !== 'function') return null;

  try {
    const api = (acquire as () => unknown)();
    return isVsCodeApi(api) ? api : null;
  } catch {
    return null;
  }
}

export function createHostBridge(api: VsCodeApi): HostBridge {
  return {
    ready: () => postToHost(api, { type: 'ready' }),
    openRule: (ghostId) => postToHost(api, { type: 'openRule', ghostId }),
    exorcise: (ghostId) => postToHost(api, { type: 'exorcise', ghostId }),
    receive: (payload) => isHostToPanel(payload) ? payload : null,
  };
}

function globalAcquireVsCodeApi(): unknown {
  return (globalThis as Record<string, unknown>)['acquireVsCodeApi'];
}

function isVsCodeApi(value: unknown): value is VsCodeApi {
  return isRecord(value) && typeof value.postMessage === 'function';
}

function postToHost(api: VsCodeApi, message: PanelToHost): HostPostResult {
  try {
    api.postMessage(message);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to send message to the extension host.' };
  }
}

function isHostToPanel(value: unknown): value is HostToPanel {
  if (!isRecord(value) || typeof value.type !== 'string') return false;

  switch (value.type) {
    case 'scan':
      return isRepoSnapshot(value.snapshot)
        && isScanResult(value.result)
        && isIsoDate(value.today);
    case 'runs':
      return isArrayOf(value.runs, isRunStatus);
    case 'exorcised':
      return typeof value.ghostId === 'string';
    default:
      return false;
  }
}

function isRepoSnapshot(value: unknown): value is RepoSnapshot {
  return isRecord(value)
    && typeof value.name === 'string'
    && isSource(value.source)
    && typeof value.isDemo === 'boolean'
    && isIsoDate(value.scannedAt)
    && isStringArray(value.files)
    && isStringRecord(value.contents)
    && isStringRecord(value.lastModified)
    && Object.values(value.lastModified).every(isIsoDate);
}

function isScanResult(value: unknown): value is ScanResult {
  return isRecord(value)
    && typeof value.repo === 'string'
    && typeof value.isDemo === 'boolean'
    && isIsoDate(value.scannedAt)
    && isArrayOf(value.agents, isAgentInfo)
    && isArrayOf(value.ghosts, isGhost)
    && isStringArray(value.healthyRules);
}

function isAgentInfo(value: unknown): value is AgentInfo {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.displayName === 'string'
    && isStringArray(value.resources)
    && typeof value.isDefault === 'boolean';
}

function isGhost(value: unknown): value is Ghost {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.ruleFile === 'string'
    && isGhostKind(value.kind)
    && isArrayOf(value.evidence, isEvidence)
    && isStage(value.maxStage)
    && isStringArray(value.possesses)
    && isIsoDate(value.since);
}

function isEvidence(value: unknown): value is Evidence {
  return isRecord(value)
    && isEvidenceCode(value.code)
    && typeof value.message === 'string'
    && (value.line === undefined || typeof value.line === 'number')
    && typeof value.excerpt === 'string';
}

function isRunStatus(value: unknown): value is RunStatus {
  return isRecord(value)
    && typeof value.runId === 'string'
    && typeof value.spec === 'string'
    && typeof value.agent === 'string'
    && typeof value.model === 'string'
    && isRunState(value.state)
    && (value.task === null || typeof value.task === 'string')
    && isFiniteNumber(value.iteration)
    && isFiniteNumber(value.tasksDone)
    && isFiniteNumber(value.tasksTotal)
    && typeof value.startedAt === 'string'
    && typeof value.updatedAt === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isArrayOf<T>(value: unknown, predicate: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(predicate);
}

function isStringArray(value: unknown): value is string[] {
  return isArrayOf(value, (item): item is string => typeof item === 'string');
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((item) => typeof item === 'string');
}

function isSource(value: unknown): value is RepoSnapshot['source'] {
  return typeof value === 'string' && SOURCES.has(value);
}

function isEvidenceCode(value: unknown): value is Evidence['code'] {
  return typeof value === 'string' && EVIDENCE_CODES.has(value);
}

function isGhostKind(value: unknown): value is Ghost['kind'] {
  return typeof value === 'string' && GHOST_KINDS.has(value);
}

function isStage(value: unknown): value is Ghost['maxStage'] {
  return typeof value === 'string' && STAGES.has(value);
}

function isRunState(value: unknown): value is RunStatus['state'] {
  return typeof value === 'string' && RUN_STATES.has(value);
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE.test(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
