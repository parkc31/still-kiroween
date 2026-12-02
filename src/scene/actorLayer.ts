import type { AgentLook, SceneState, Skin, SkinContext } from '../contracts';
import { seatedActor, type ActorState } from './actors';
import { CELL_NONE, type FieldResult } from './field';
import { glitchAt, glitchBadgeText } from './glitch';
import type { Poke } from './interaction';
import type { AgentPlacement, AgentRow, Rect } from './layout';
import { POKE_DURATION_MS, breathe, combineSquash, pokeSquash, tremble } from './motion';

/** Working agents drift around their seat; keep it small so they stay beside the desk. */
const WORK_DRIFT = 0.4;
const BACK_ROW_FILTER = 'brightness(0.86) saturate(0.9)';
const ROW_ORDER: readonly AgentRow[] = ['back', 'single', 'front'];
export const ACTOR_SEED = 0x51ce;

type Glitch = ReturnType<typeof glitchAt>;

/** Where and how one character is drawn this frame. Shared by the healthy and haunted layers. */
export interface AgentFrame {
  readonly placement: AgentPlacement;
  readonly actor: ActorState;
  readonly look: AgentLook;
  readonly x: number;
  readonly y: number;
  readonly sx: number;
  readonly sy: number;
  /** 0..1 share of the character box covered by rot. */
  readonly haunted: number;
}

/** Optional skin hook: lights a desk monitor while its agent works. */
interface DeskScreenSkin extends Skin {
  drawDeskScreen(c: SkinContext, x: number, y: number, glow: number): void;
}

function hasDeskScreen(skin: Skin): skin is DeskScreenSkin {
  return typeof (skin as Partial<DeskScreenSkin>).drawDeskScreen === 'function';
}

export function coverage(field: FieldResult, area: Rect): number {
  const first = { column: Math.max(0, Math.floor(area.x / field.cellSize)), row: Math.max(0, Math.floor(area.y / field.cellSize)) };
  const last = {
    column: Math.min(field.columns - 1, Math.floor((area.x + area.width) / field.cellSize)),
    row: Math.min(field.rows - 1, Math.floor((area.y + area.height) / field.cellSize)),
  };
  let total = 0;
  let haunted = 0;
  for (let row = first.row; row <= last.row; row += 1) {
    for (let column = first.column; column <= last.column; column += 1) {
      total += 1;
      if ((field.cells[row * field.columns + column] ?? CELL_NONE) !== CELL_NONE) haunted += 1;
    }
  }
  return total === 0 ? 0 : haunted / total;
}

function pokeProgress(pokes: readonly Poke[], agentId: string, timeMs: number): number {
  const latest = pokes.filter((poke) => poke.agentId === agentId).at(-1);
  return latest === undefined ? 1 : (timeMs - latest.startedAtMs) / POKE_DURATION_MS;
}

export interface FrameInputs {
  readonly placements: readonly AgentPlacement[];
  readonly state: SceneState;
  readonly actors: readonly ActorState[];
  readonly field: FieldResult;
  readonly timeMs: number;
  readonly pokes: readonly Poke[];
}

export function agentFrames(inputs: FrameInputs): readonly AgentFrame[] {
  const { placements, state, actors, field, timeMs, pokes } = inputs;
  const agents = new Map(state.agents.map((agent) => [agent.id, agent]));
  const runs = new Map(state.runtimes.map((runtime) => [runtime.agentId, runtime.run]));
  return placements.flatMap((placement, index): AgentFrame[] => {
    const agent = agents.get(placement.agentId);
    if (agent === undefined) return [];
    const actor = actors.find((candidate) => candidate.agentId === agent.id) ?? seatedActor(agent.id);
    const haunted = coverage(field, placement.protectedArea);
    const squash = combineSquash(
      breathe(actor.pose, timeMs, index, state.reducedMotion),
      pokeSquash(state.reducedMotion ? 1 : pokeProgress(pokes, agent.id, timeMs)),
    );
    const shiver = tremble(haunted, timeMs, index, state.reducedMotion);
    return [{
      placement,
      actor,
      look: { agentId: agent.id, displayName: agent.displayName, model: runs.get(agent.id)?.model ?? null, index },
      x: placement.seat.x + (actor.position.x * WORK_DRIFT + shiver) * placement.scale,
      y: placement.seat.y + actor.position.y * WORK_DRIFT * placement.scale,
      sx: placement.scale * squash.sx,
      sy: placement.scale * squash.sy,
      haunted,
    }];
  });
}

/** Runs `draw` with the origin at the character's feet, scaled and squashed. */
export function withAgentFrame(ctx: CanvasRenderingContext2D, frame: AgentFrame, draw: () => void): void {
  ctx.save();
  if (frame.placement.row === 'back') ctx.filter = BACK_ROW_FILTER;
  ctx.translate(frame.x, frame.y);
  ctx.scale(frame.sx, frame.sy);
  draw();
  ctx.restore();
}

/** Draws a character plus, during the final stage, its red and cyan offset copies. */
export function drawGlitched(ctx: CanvasRenderingContext2D, glitch: Glitch, draw: () => void): void {
  if (glitch.active) {
    for (const offset of [glitch.redOffset, glitch.cyanOffset]) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(offset, 0);
      draw();
      ctx.restore();
    }
  }
  draw();
}

function screenGlow(frame: AgentFrame, timeMs: number, reducedMotion: boolean): number {
  if (frame.actor.pose !== 'working') return 0;
  if (reducedMotion) return 0.6;
  const flicker = 0.6 + 0.25 * Math.sin(timeMs / 70 + frame.look.index * 2) + 0.15 * Math.sin(timeMs / 23 + frame.look.index);
  return Math.min(1, Math.max(0, flicker));
}

function drawDesk(context: SkinContext, skin: Skin, frame: AgentFrame): void {
  const { desk, scale, row } = frame.placement;
  context.ctx.save();
  if (row === 'back') context.ctx.filter = BACK_ROW_FILTER;
  context.ctx.translate(desk.x, desk.y);
  context.ctx.scale(scale, scale);
  skin.drawDesk(context, 0, 0);
  const glow = screenGlow(frame, context.t, context.reducedMotion);
  if (glow > 0 && hasDeskScreen(skin)) skin.drawDeskScreen(context, 0, 0, glow);
  context.ctx.restore();
}

function possessionGlitch(phase: number): number {
  return Math.floor(Math.max(0, phase)) % 6 === 0 ? 0.35 : 0;
}

function drawActor(context: SkinContext, skin: Skin, frame: AgentFrame, state: SceneState, glitch: Glitch, phase: number): void {
  const { actor, look, placement } = frame;
  withAgentFrame(context.ctx, frame, () => drawGlitched(context.ctx, glitch, () => {
    skin.drawAgent(context, look, 0, 0, actor.pose, actor.frame);
  }));
  if (actor.pose === 'blocked') skin.drawMiniGhost(context, frame.x + 20 * placement.scale, frame.y - 54 * placement.scale);
  const run = state.runtimes.find((runtime) => runtime.agentId === look.agentId)?.run ?? null;
  if (run === null) return;
  const possessed = state.ghosts.some((ghost) => ghost.possesses.includes(look.agentId));
  const badgeGlitch = possessed ? possessionGlitch(phase) : 0;
  skin.drawBadge(context, glitchBadgeText(run.model, glitch, look.index + 1), placement.head.x, placement.head.y - 8, Math.max(glitch.active ? 1 : 0, badgeGlitch));
}

/** Draws each row back to front: desks first, then the characters standing beside them. */
export function drawActorRows(
  context: SkinContext,
  frames: readonly AgentFrame[],
  state: SceneState,
  skin: Skin,
  glitch: Glitch,
  phase: number,
): void {
  for (const row of ROW_ORDER) {
    const inRow = frames.filter((frame) => frame.placement.row === row);
    inRow.forEach((frame) => drawDesk(context, skin, frame));
    inRow.forEach((frame) => drawActor(context, skin, frame, state, glitch, phase));
  }
}
