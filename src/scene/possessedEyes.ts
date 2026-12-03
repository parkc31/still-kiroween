import type { AgentLook, AgentPose, SceneState, Skin, SkinContext } from '../contracts';
import { withAgentFrame, type AgentFrame } from './actorLayer';
import { CELL_FULL, CELL_NONE, type FieldResult } from './field';
import type { Point, Rect } from './layout';

export const POSSESSED_EYE_COLOR = '#b0101a';
export const POSSESSED_EYE_CORE_COLOR = '#ff6b74';

/** Scene pixels around the eye centers that count as the local eye region. */
const EYE_REGION_PADDING = 2;
const MIN_EYE_ALPHA = 0.5;
const MIN_GLOW_RADIUS = 2.5;
const MAX_GLOW_RADIUS = 5;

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
const SCARY_EYES: PossessedEyeAppearance = { level: 'scary', alpha: 1, glowRadius: MAX_GLOW_RADIUS };

/**
 * 0 unless every eye center sits in a fully haunted cell, otherwise the share
 * of fully haunted cells in the padded eye region. Only CELL_FULL counts: the
 * dither fringe shifts with the animation phase, full cells do not, so the
 * eyes never flash on and off at the wave front.
 */
export function eyeFieldCoverage(field: FieldResult, eyes: readonly Point[]): number {
  if (eyes.length === 0) return 0;
  if (!eyes.every((eye) => cellAt(field, eye) === CELL_FULL)) return 0;
  return fullCoverage(field, eyeRegion(eyes));
}

/**
 * Red eyes belong only to directly possessed agents whose eyes the haunting
 * already covers. Healthy agents never get them, including at the final stage.
 */
export function possessedEyeAppearance(
  agentId: string,
  state: SceneState,
  eyeCoverage: number,
): PossessedEyeAppearance {
  const possessed = state.ghosts.some((ghost) => (
    !state.exorcised.includes(ghost.id) && ghost.possesses.includes(agentId)
  ));
  if (!possessed) return HIDDEN_EYES;
  const amount = normalizedCoverage(eyeCoverage);
  if (amount <= 0) return HIDDEN_EYES;
  if (amount >= 1) return SCARY_EYES;
  return {
    level: 'suspicious',
    alpha: MIN_EYE_ALPHA + (1 - MIN_EYE_ALPHA) * amount,
    glowRadius: MIN_GLOW_RADIUS + (MAX_GLOW_RADIUS - MIN_GLOW_RADIUS) * amount,
  };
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
  field: FieldResult,
): void {
  if (!isPossessedEyesSkin(skin)) return;
  for (const frame of frames) {
    const appearance = possessedEyeAppearance(frame.look.agentId, state, eyeFieldCoverage(field, frame.eyes));
    if (appearance.level === 'none') continue;
    withAgentFrame(context.ctx, frame, () => {
      skin.drawPossessedEyes(context, frame.look, 0, 0, frame.actor.pose, frame.actor.frame, appearance);
    });
  }
}

function cellAt(field: FieldResult, point: Point): number {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return CELL_NONE;
  const column = Math.floor(point.x / field.cellSize);
  const row = Math.floor(point.y / field.cellSize);
  if (column < 0 || row < 0 || column >= field.columns || row >= field.rows) return CELL_NONE;
  return field.cells[row * field.columns + column] ?? CELL_NONE;
}

function eyeRegion(eyes: readonly Point[]): Rect {
  const xs = eyes.map((eye) => eye.x);
  const ys = eyes.map((eye) => eye.y);
  const x = Math.min(...xs) - EYE_REGION_PADDING;
  const y = Math.min(...ys) - EYE_REGION_PADDING;
  return {
    x,
    y,
    width: Math.max(...xs) + EYE_REGION_PADDING - x,
    height: Math.max(...ys) + EYE_REGION_PADDING - y,
  };
}

function fullCoverage(field: FieldResult, area: Rect): number {
  const first = { column: Math.max(0, Math.floor(area.x / field.cellSize)), row: Math.max(0, Math.floor(area.y / field.cellSize)) };
  const last = {
    column: Math.min(field.columns - 1, Math.floor((area.x + area.width) / field.cellSize)),
    row: Math.min(field.rows - 1, Math.floor((area.y + area.height) / field.cellSize)),
  };
  let total = 0;
  let full = 0;
  for (let row = first.row; row <= last.row; row += 1) {
    for (let column = first.column; column <= last.column; column += 1) {
      total += 1;
      if (field.cells[row * field.columns + column] === CELL_FULL) full += 1;
    }
  }
  return total === 0 ? 0 : full / total;
}

function normalizedCoverage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function isPossessedEyesSkin(skin: Skin): skin is PossessedEyesSkin {
  return typeof (skin as Partial<PossessedEyesSkin>).drawPossessedEyes === 'function';
}
