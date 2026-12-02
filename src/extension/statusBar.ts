import type { Ghost, Haunting, RunStatus } from '../contracts.js';

export interface StatusBarInput {
  ghosts: readonly Ghost[];
  runs: readonly RunStatus[];
  denied?: number;
  hauntings?: readonly Haunting[];
}

export interface StatusBarState {
  text: string;
  warning: boolean;
}

function deniedCount(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

function workingAgentCount(runs: readonly RunStatus[]): number {
  return new Set(
    runs
      .filter((run) => run.state === 'working')
      .map((run) => run.agent)
  ).size;
}

function hasFinalHaunting(hauntings: readonly Haunting[]): boolean {
  return hauntings.some((haunting) => haunting.final || haunting.spread >= 1);
}

/** Formats the status bar text and final-stage warning state without side effects. */
export function buildStatusBarState(input: StatusBarInput): StatusBarState {
  const denied = deniedCount(input.denied);
  const working = workingAgentCount(input.runs);

  return {
    text: `👻 ${input.ghosts.length} ghosts · ${working} agents working · ${denied} denied`,
    warning: hasFinalHaunting(input.hauntings ?? [])
  };
}

export function formatStatusBar(
  ghosts: readonly Ghost[],
  runs: readonly RunStatus[],
  denied = 0,
  hauntings: readonly Haunting[] = []
): StatusBarState {
  return buildStatusBarState({ ghosts, runs, denied, hauntings });
}
