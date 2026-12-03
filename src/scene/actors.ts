import type { AgentPose, AgentRuntime, RunStatus } from '../contracts';
import type { Point } from './layout';
import { idleRoute } from './motion';
import { mulberry32 } from './rng';

const CELEBRATION_DURATION_MS = 1_200;
const WORKING_CYCLE_MS = 1_400;
const WORKING_MIN_X_RADIUS = 1;
const WORKING_X_RADIUS_VARIATION = 1;
const WORKING_MIN_Y_RADIUS = 0.35;
const WORKING_Y_RADIUS_VARIATION = 0.65;
const TAU = Math.PI * 2;
const FNV_OFFSET_BASIS = 2_166_136_261;
const FNV_PRIME = 16_777_619;

export type ActorRunState = RunStatus['state'] | 'stalled' | null;

/** A renderer-facing actor state. Position is an offset from the actor's desk. */
export interface ActorState {
  agentId: string;
  pose: AgentPose;
  position: Point;
  frame: number;
  elapsedMs: number;
  runState: ActorRunState;
}

/**
 * Advances actor poses and desk-relative movement without reading wall-clock time.
 * The same prior state, runtime sequence, delta, and seed always produce the same result.
 */
export function stepActors(
  previous: readonly ActorState[],
  runtimes: readonly AgentRuntime[],
  deltaMs: number,
  seed: number,
): ActorState[] {
  const safeDeltaMs = normaliseDelta(deltaMs);

  return runtimes.map((runtime) => {
    const prior = previous.find((actor) => actor.agentId === runtime.agentId);
    const runState = runtimeState(runtime);
    const elapsedMs = elapsedFor(prior, runState, safeDeltaMs);
    const pose = poseFor(runState, elapsedMs);

    return {
      agentId: runtime.agentId,
      pose,
      position: positionFor(runtime.agentId, pose, elapsedMs, seed),
      frame: frameFor(pose, elapsedMs),
      elapsedMs,
      runState,
    };
  });
}

function elapsedFor(
  previous: ActorState | undefined,
  runState: ActorRunState,
  deltaMs: number,
): number {
  if (runState === 'done') {
    return previous?.runState === 'done' ? previous.elapsedMs + deltaMs : 0;
  }

  if (previous?.runState === runState) {
    return previous.elapsedMs + deltaMs;
  }

  return 0;
}

function poseFor(runState: ActorRunState, elapsedMs: number): AgentPose {
  if (runState === 'working') {
    return 'working';
  }
  if (runState === 'done' && elapsedMs < CELEBRATION_DURATION_MS) {
    return 'celebrate';
  }
  if (runState === 'blocked' || runState === 'stalled') {
    return 'blocked';
  }
  if (runState === 'waiting') {
    return 'waiting';
  }
  return 'seated';
}

function positionFor(
  agentId: string,
  pose: AgentPose,
  elapsedMs: number,
  seed: number,
): Point {
  const actorSeed = seedFor(agentId, seed);
  if (pose === 'seated') {
    return idleRoute(actorSeed, elapsedMs, false);
  }
  if (pose !== 'working') {
    return { x: 0, y: 0 };
  }

  const random = mulberry32(actorSeed);
  const phase = random() * TAU;
  const xRadius = WORKING_MIN_X_RADIUS + random() * WORKING_X_RADIUS_VARIATION;
  const yRadius = WORKING_MIN_Y_RADIUS + random() * WORKING_Y_RADIUS_VARIATION;
  const angle = phase + (elapsedMs / WORKING_CYCLE_MS) * TAU;

  return {
    x: Math.cos(angle) * xRadius,
    y: -Math.abs(Math.sin(angle)) * yRadius,
  };
}

function frameFor(pose: AgentPose, elapsedMs: number): number {
  if (pose === 'celebrate') {
    return Math.min(1, elapsedMs / CELEBRATION_DURATION_MS);
  }
  if (pose === 'working') {
    return cycleFrame(elapsedMs, WORKING_CYCLE_MS);
  }
  return cycleFrame(elapsedMs, WORKING_CYCLE_MS * 2);
}

function runtimeState(runtime: AgentRuntime): ActorRunState {
  const state = runtime.run === null ? null : (runtime.run.state as string);
  if (state === 'stalled') {
    return state;
  }
  if (
    state === 'working' ||
    state === 'done' ||
    state === 'blocked' ||
    state === 'waiting' ||
    state === 'idle' ||
    state === 'stopped'
  ) {
    return state;
  }
  return null;
}

function cycleFrame(elapsedMs: number, durationMs: number): number {
  return (elapsedMs % durationMs) / durationMs;
}

function normaliseDelta(deltaMs: number): number {
  return Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;
}

function seedFor(agentId: string, seed: number): number {
  return (hashAgentId(agentId) ^ normaliseSeed(seed)) >>> 0;
}

function hashAgentId(agentId: string): number {
  return Array.from(agentId).reduce(
    (hash, character) => Math.imul(hash ^ character.charCodeAt(0), FNV_PRIME) >>> 0,
    FNV_OFFSET_BASIS,
  );
}

function normaliseSeed(seed: number): number {
  return Number.isFinite(seed) ? Math.trunc(seed) >>> 0 : 0;
}


export function seatedActor(agentId: string): ActorState {
  return { agentId, pose: 'seated', position: { x: 0, y: 0 }, frame: 0, elapsedMs: 0, runState: null };
}
