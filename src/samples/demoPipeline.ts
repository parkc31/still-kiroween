import type { AgentInfo, RunStatus, ScanResult } from '../contracts';

interface DemoPipelineProfile {
  readonly sampleAgentId: string;
  readonly displayName: string;
  readonly source: {
    readonly spec: string;
    readonly agent: string;
  };
  readonly totalTasks: number;
  /** Maps the recorded top-level task number to concise English demo copy. */
  readonly taskTitles: Readonly<Record<number, string>>;
}

/**
 * Presentation-only aliases for the bundled recording.
 * The web demo keeps the recording's model and status, while these profiles
 * connect its real spec runs to the three agents in the demo repository.
 */
const demoPipelineProfiles: readonly DemoPipelineProfile[] = [
  {
    sampleAgentId: 'api-dev',
    displayName: 'API Dev',
    source: { spec: 'ghost-scanner', agent: 'scanner-dev' },
    totalTasks: 8,
    taskTitles: {
      2: 'Parse rule files',
      3: 'Detect haunted rules',
      4: 'Link haunted agents',
      5: 'Calculate haunting fixes',
      6: 'Run property tests',
      7: 'Capture repository snapshot',
      8: 'Prepare public API',
      9: 'Package scanner skill',
    },
  },
  {
    sampleAgentId: 'planner',
    displayName: 'Planner',
    source: { spec: 'haunted-panel', agent: 'panel-dev' },
    totalTasks: 8,
    taskTitles: {
      1: 'Set engine boundary',
      2: 'Manage panel state',
      3: 'Render panel UI',
      4: 'Connect host bridge',
      5: 'Build web demo',
      6: 'Prepare repair detail',
      7: 'Assemble panel',
      8: 'Integrate demo sample',
    },
  },
  {
    sampleAgentId: 'tester',
    displayName: 'Tester',
    source: { spec: 'kiro-extension', agent: 'extension-dev' },
    totalTasks: 9,
    taskTitles: {
      1: 'Create workspace snapshot',
      2: 'Read repository history',
      3: 'Add editor diagnostics',
      4: 'Build quick fixes',
      5: 'Watch runner status',
      6: 'Connect webview',
      7: 'Register extension host',
      8: 'Package extension',
      9: 'Integrate real engine',
    },
  },
];

/** Applies concise English names only to the haunted-demo scan result. */
export function presentDemoPipelineAgents(result: ScanResult): ScanResult {
  return {
    ...result,
    agents: result.agents.map(presentDemoAgent),
  };
}

/** Matches a demo repository agent with the corresponding recorded source run. */
export function presentDemoPipelineRuns(
  agents: readonly AgentInfo[],
  recordedRuns: readonly RunStatus[],
): readonly RunStatus[] {
  return agents.flatMap((agent) => {
    const profile = profileForAgent(agent.id);
    const sourceRun = profile === undefined ? undefined : recordedRuns.find(matchesSource(profile));
    return profile === undefined || sourceRun === undefined ? [] : [presentDemoRun(profile, sourceRun)];
  });
}

function presentDemoAgent(agent: AgentInfo): AgentInfo {
  const profile = profileForAgent(agent.id);
  return profile === undefined ? agent : { ...agent, displayName: profile.displayName };
}

function presentDemoRun(profile: DemoPipelineProfile, sourceRun: RunStatus): RunStatus {
  const taskNumber = recordedTaskNumber(sourceRun.task);
  const completed = taskNumber === null
    ? boundedCompleted(sourceRun.tasksDone, profile.totalTasks)
    : Math.min(profile.totalTasks - 1, Math.max(0, taskNumber - 1));

  return {
    ...sourceRun,
    runId: `demo:${profile.sampleAgentId}`,
    agent: profile.sampleAgentId,
    task: taskNumber === null
      ? 'Continue recorded task'
      : profile.taskTitles[taskNumber] ?? 'Continue recorded task',
    tasksDone: completed,
    tasksTotal: profile.totalTasks,
  };
}

function profileForAgent(agentId: string): DemoPipelineProfile | undefined {
  return demoPipelineProfiles.find((profile) => profile.sampleAgentId === agentId);
}

function matchesSource(profile: DemoPipelineProfile): (run: RunStatus) => boolean {
  return (run) => run.spec === profile.source.spec && run.agent === profile.source.agent;
}

function recordedTaskNumber(task: string | null): number | null {
  if (task === null) return null;
  const match = /^(\d+)(?:\.\d+)?\./.exec(task.trim());
  return match === null ? null : Number(match[1]);
}

function boundedCompleted(value: number, total: number): number {
  return Number.isFinite(value) ? Math.min(total - 1, Math.max(0, Math.floor(value))) : 0;
}
