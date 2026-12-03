import type { AgentLook, AgentPose, SceneState, Skin, SkinContext, Stage } from '../contracts';
import { withAgentFrame, type AgentFrame } from './actorLayer';

export const POSSESSED_EYE_COLOR = '#b0101a';
export const POSSESSED_EYE_CORE_COLOR = '#ff6b74';

const STAGE_RANK: Readonly<Record<Stage, number>> = {
  cute: 0,
  suspicious: 1,
  scary: 2,
};

export type PossessedEyeLevel = 'none' | 'suspicious' | 'scary';

export interface PossessedEyeAppearance {
  readonly level: PossessedEyeLevel;
  readonly alpha: number;
  readonly glowRadius: number;
}

export interface PossessedEyesSkin extends Skin {
  drawPossessedEyes(
    c: SkinContext,
    look: AgentLook,
    x: number,
    y: number,
    pose: AgentPose,
    frame: number,
    appearance: PossessedEyeAppearance,
  ): void;
}

const HIDDEN_EYES: PossessedEyeAppearance = { level: 'none', alpha: 0, glowRadius: 0 };
const SUSPICIOUS_EYES: PossessedEyeAppearance = { level: 'suspicious', alpha: 0.28, glowRadius: 2.5 };
const SCARY_EYES: PossessedEyeAppearance = { level: 'scary', alpha: 1, glowRadius: 5 };

/** Resolves only direct possession. Final-stage room collapse never marks healthy agents. */
export function possessedEyeAppearance(
  agentId: string,
  state: SceneState,
  hauntedCoverage: number,
): PossessedEyeAppearance {
  const activeGhostIds = state.ghosts
    .filter((ghost) => !state.exorcised.includes(ghost.id) && ghost.possesses.includes(agentId))
    .map((ghost) => ghost.id);
  if (activeGhostIds.length === 0) return HIDDEN_EYES;
  if (normalizedCoverage(hauntedCoverage) > 0) return SCARY_EYES;

  const stage = highestStage(activeGhostIds, state);
  if (stage === 'scary') return SCARY_EYES;
  if (stage === 'suspicious') return SUSPICIOUS_EYES;
  return HIDDEN_EYES;
}

/** Eyes stay static. This is deterministic and has a brightness frequency of 0 Hz. */
export function possessedEyeBrightness(
  appearance: PossessedEyeAppearance,
  _elapsedMs: number,
  _reducedMotion: boolean,
): number {
  return appearance.alpha;
}

export function drawPossessedEyeLayer(
  context: SkinContext,
  frames: readonly AgentFrame[],
  state: SceneState,
  skin: Skin,
): void {
  if (!isPossessedEyesSkin(skin)) return;
  for (const frame of frames) {
    const appearance = possessedEyeAppearance(frame.look.agentId, state, frame.haunted);
    if (appearance.level === 'none') continue;
    withAgentFrame(context.ctx, frame, () => {
      skin.drawPossessedEyes(context, frame.look, 0, 0, frame.actor.pose, frame.actor.frame, appearance);
    });
  }
}

function highestStage(ghostIds: readonly string[], state: SceneState): Stage | null {
  const ids = new Set(ghostIds);
  return state.hauntings.reduce<Stage | null>((highest, haunting) => {
    if (!ids.has(haunting.ghostId)) return highest;
    return highest === null || STAGE_RANK[haunting.stage] > STAGE_RANK[highest]
      ? haunting.stage
      : highest;
  }, null);
}

function normalizedCoverage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function isPossessedEyesSkin(skin: Skin): skin is PossessedEyesSkin {
  return typeof (skin as Partial<PossessedEyesSkin>).drawPossessedEyes === 'function';
}
