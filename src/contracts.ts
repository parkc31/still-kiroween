/**
 * Still Kiroween 공유 계약 (v2: Kiro IDE 확장 + 웹 데모).
 * spec A(ghost-scanner), B(haunted-room), C(haunted-panel), D(kiro-extension)가 이 타입으로만 만난다.
 * 사람만 고친다 (builder 계열 에이전트 권한으로 막혀 있음). 변경 제안은 docs/contract-changes.md.
 */

/** YYYY-MM-DD */
export type ISODate = string;
/** ISO-8601 datetime */
export type ISODateTime = string;

/* ═════════════ A. 스캐너 ═════════════ */

/** 스캔 입력. 소스(내장 샘플, 확장의 워크스페이스, 로컬 git)와 무관한 형태 */
export interface RepoSnapshot {
  name: string;
  source: 'sample' | 'workspace' | 'local';
  /** 데모용으로 만든 저장소면 true → 화면에 "Demo" 표시 */
  isDemo: boolean;
  /** 스냅샷을 뜬 날 = 계산 기준 "오늘" */
  scannedAt: ISODate;
  /** 모든 파일 경로 (POSIX, 루트 기준, 앞의 ./ 없음) */
  files: string[];
  /** .kiro/** 전부 + package.json 내용. 락파일은 키만 있어도 됨 */
  contents: Record<string, string>;
  /** .kiro/** 파일별 마지막 커밋 날짜 */
  lastModified: Record<string, ISODate>;
}

// 2026-11-27 v3: "죽었는데 살아 있는 척하는 규칙" 5종. manifest-conflict·stale-tasks 제거, legacy-hook·legacy-agent 추가.
export type EvidenceCode = 'dead-path' | 'legacy-hook' | 'legacy-agent' | 'zero-match' | 'broken-hook';
export type GhostKind = 'possessing' | 'zombie' | 'wandering';
export type Stage = 'cute' | 'suspicious' | 'scary';

export interface Evidence {
  code: EvidenceCode;
  /** 영어 한 문장 */
  message: string;
  /** 규칙 파일 안 1-based 줄 번호 (알 수 있으면) */
  line?: number;
  /** 근거 원문 한 줄 (최대 160자) */
  excerpt: string;
}

export interface AgentInfo {
  /** 파일 이름 기반 id. 기본 에이전트는 "kiro" */
  id: string;
  displayName: string;
  /** resources의 file:// glob (접두사 뗀 것) */
  resources: string[];
  isDefault: boolean;
}

export interface Ghost {
  id: string;
  ruleFile: string;
  kind: GhostKind;
  evidence: Evidence[];
  maxStage: Stage;
  /** 빙의된 에이전트 id들. wandering이면 [] */
  possesses: string[];
  /** 규칙 파일 lastModified (없으면 scannedAt) */
  since: ISODate;
}

export interface ScanResult {
  repo: string;
  isDemo: boolean;
  scannedAt: ISODate;
  agents: AgentInfo[];
  ghosts: Ghost[];
  healthyRules: string[];
}

/**
 * 번짐 상태. 0..1로 정규화한 값만 계약에 둔다 (화풍과 해상도는 B가 정함).
 * spread 0 = 안 번짐, 1 = 마지막 단계(방 전체 + 정상 에이전트까지)
 */
export interface Haunting {
  ghostId: string;
  stage: Stage;
  daysNeglected: number;
  spread: number;
  /** 마지막 단계 여부 (spread >= 1) */
  final: boolean;
}

export interface Exorcism {
  ghostId: string;
  /** 영어 한 줄 */
  title: string;
  /** unified diff (없으면 빈 문자열) */
  diff: string;
  /** 영어 안내 */
  note: string;
  /** 확장이 바로 적용할 수 있는 편집 (있을 때만). 줄 단위 교체 */
  edits: { file: string; line: number; newText: string | null }[];
}

export type ScanFn = (snapshot: RepoSnapshot) => ScanResult;
export type HauntingAtFn = (ghost: Ghost, today: ISODate) => Haunting;
export type ExorciseFn = (ghost: Ghost, snapshot: RepoSnapshot) => Exorcism;

/* ═════════════ 파이프라인 런타임 (scripts/kiro-loop.sh가 씀) ═════════════ */

/** .still-kiroween/runs/<spec>.json — 루프 하나의 현재 상태 */
export interface RunStatus {
  runId: string;
  spec: string;
  /** .kiro/agents 의 에이전트 id (캐릭터와 연결) */
  agent: string;
  /** 표시용 모델 이름. 예: "GPT-5.6 Sol" */
  model: string;
  state: 'working' | 'done' | 'blocked' | 'waiting' | 'idle' | 'stopped';
  /** 지금 하는 작업 번호와 제목 */
  task: string | null;
  iteration: number;
  tasksDone: number;
  tasksTotal: number;
  startedAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** .still-kiroween/events.jsonl 한 줄 */
export interface PipelineEvent {
  ts: ISODateTime;
  spec: string;
  agent: string;
  model: string;
  type: 'loop_start' | 'iteration_start' | 'task_done' | 'blocked' | 'stalled' | 'timeout' | 'waiting_merge' | 'loop_done' | 'human' | 'verified' | 'verify_failed' | 'verify_fixed' | 'scope_violation' | 'fatal'
    | 'preflight_failed' | 'integrity_violation'
    | 'design_eval_start' | 'design_eval_pass' | 'design_eval_fail' | 'design_eval_skipped' | 'design_eval_giveup';
  task?: string;
  note?: string;
}

/* ═════════════ B. 장면 ═════════════ */

export interface AgentRuntime {
  agentId: string;
  /** 루프가 이 에이전트를 쓰고 있으면 그 상태, 아니면 null (앉아서 쉬는 상태) */
  run: RunStatus | null;
}

export interface SceneState {
  agents: AgentInfo[];
  runtimes: AgentRuntime[];
  ghosts: Ghost[];
  hauntings: Haunting[];
  exorcised: string[];
  selectedGhostId: string | null;
  reducedMotion: boolean;
}

export interface SceneStats {
  /** 오염된 영역 비율 0~1 */
  hauntedRatio: number;
}

export interface SceneHandle {
  update(state: SceneState): void;
  onGhostClick(cb: (ghostId: string) => void): void;
  onAgentClick(cb: (agentId: string) => void): void;
  getStats(): SceneStats;
  destroy(): void;
}

/* ---------- Skin: 그림 담당 (B 엔진이 호출, E clay-skin이 구현) ---------- */

export type AgentPose = 'seated' | 'working' | 'celebrate' | 'blocked' | 'waiting';
export type PropKind = 'scroll' | 'board' | 'clock'; // scroll=steering, board=agent 프로필(legacy-agent), clock=hook

export interface AgentLook {
  agentId: string;
  displayName: string;
  /** 지금 이 에이전트를 돌리는 모델 표시 이름 (없으면 null) — 모델 계열별로 생김새 포인트가 달라짐 */
  model: string | null;
  /** 0..n 에이전트 순서 (색·소품 배정용) */
  index: number;
}

export interface SkinContext {
  ctx: CanvasRenderingContext2D;
  /** ms, 애니메이션 시간 */
  t: number;
  reducedMotion: boolean;
}

export interface Skin {
  id: string;
  /** 공포 팔레트: 어두운 → 밝은 4단계 + 액센트 빨강 (벅샷 룰렛 계열, 확정) */
  horror: { levels: [string, string, string, string]; accent: string };
  drawBackground(c: SkinContext, w: number, h: number): void;
  drawProp(c: SkinContext, kind: PropKind, x: number, y: number, stage: Stage | null, exorcise: number): void;
  drawDesk(c: SkinContext, x: number, y: number): void;
  /** frame: 포즈 안 애니메이션 진행 0..1 */
  drawAgent(c: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number): void;
  /** 엔진이 이 결과를 오염 셀 마스크로 잘라서 "틈 사이로만" 보이게 한다 */
  drawSilhouette(c: SkinContext, x: number, y: number, scale: number): void;
  /** glitch 0..1 (마지막 단계·빙의 흔들림) */
  drawBadge(c: SkinContext, text: string, x: number, y: number, glitch: number): void;
  /** 막힌 캐릭터에 붙는 작은 유령 */
  drawMiniGhost(c: SkinContext, x: number, y: number): void;
}

export type CreateSceneFn = (canvas: HTMLCanvasElement, skin?: Skin) => SceneHandle;

/** 장면 논리 좌표계 (실제 해상도와 화풍은 B와 디자인 결정에 따름) */
export const SCENE_WIDTH = 480;
export const SCENE_HEIGHT = 300;

/* ═════════════ C ↔ D 웹뷰 메시지 ═════════════ */

export type HostToPanel =
  | { type: 'scan'; snapshot: RepoSnapshot; result: ScanResult; today: ISODate }
  | { type: 'runs'; runs: RunStatus[] }
  | { type: 'exorcised'; ghostId: string };

export type PanelToHost =
  | { type: 'ready' }
  | { type: 'openRule'; ghostId: string }
  | { type: 'exorcise'; ghostId: string };
