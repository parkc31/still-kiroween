import type { AgentLook, AgentPose, SceneState, Skin, SkinContext } from '../contracts';
import { seatedActor, type ActorState } from './actors';
import { displayModel } from './displayModel';
import { CELL_NONE, type FieldResult } from './field';
import { glitchAt, glitchBadgeText } from './glitch';
import type { Poke } from './interaction';
import type { AgentPlacement, AgentRow, Point, PropPlacement, Rect } from './layout';
import { POKE_DURATION_MS, breathe, combineSquash, pokeSquash, possessionPull, tremble } from './motion';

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
  readonly head: { readonly x: number; readonly y: number };
  readonly bodyArea: Rect;
  readonly clickArea: Rect;
  /** 0..1 share of the character box covered by rot. */
  readonly haunted: number;
  /** Scene-space eye centers before tremble and squash, so field tests stay stable. */
  readonly eyes: readonly Point[];
}

export interface AgentGeometry {
  readonly bounds: Rect;
  readonly head: Point;
  /** Optional eye centers in the same local space as `bounds`. */
  readonly eyes?: readonly Point[];
}

/** Optional skin hook for pose-specific visible bounds and head placement. */
export interface AgentGeometrySkin extends Skin {
  measureAgent(
    look: AgentLook,
    pose: AgentPose,
    frame: number,
    reducedMotion: boolean,
  ): AgentGeometry | null;
}

/** Optional skin hook that keeps the contact shadow on the desk pair's floor plane. */
export interface AgentShadowSkin extends Skin {
  drawAgentShadow(
    c: SkinContext,
    look: AgentLook,
    x: number,
    y: number,
    pose: AgentPose,
    frame: number,
  ): void;
}

/** Optional skin hook: lights a desk monitor while its agent works. */
interface DeskScreenSkin extends Skin {
  drawDeskScreen(c: SkinContext, x: number, y: number, glow: number): void;
}

function hasDeskScreen(skin: Skin): skin is DeskScreenSkin {
  return typeof (skin as Partial<DeskScreenSkin>).drawDeskScreen === 'function';
}

function hasAgentGeometry(skin: Skin | undefined): skin is AgentGeometrySkin {
  return typeof (skin as Partial<AgentGeometrySkin> | undefined)?.measureAgent === 'function';
}

function hasAgentShadow(skin: Skin): skin is AgentShadowSkin {
  return typeof (skin as Partial<AgentShadowSkin>).drawAgentShadow === 'function';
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
  readonly props?: readonly PropPlacement[];
  readonly state: SceneState;
  readonly actors: readonly ActorState[];
  readonly field: FieldResult;
  readonly timeMs: number;
  readonly pokes: readonly Poke[];
  readonly skin?: Skin;
}

export function agentFrames(inputs: FrameInputs): readonly AgentFrame[] {
  const { placements, props = [], state, actors, field, timeMs, pokes, skin } = inputs;
  const agents = new Map(state.agents.map((agent) => [agent.id, agent]));
  const runs = new Map(state.runtimes.map((runtime) => [runtime.agentId, runtime.run]));
  const propsByGhost = new Map(props.map((prop) => [prop.ghostId, prop]));
  return placements.flatMap((placement, index): AgentFrame[] => {
    const agent = agents.get(placement.agentId);
    if (agent === undefined) return [];
    const actor = actors.find((candidate) => candidate.agentId === agent.id) ?? seatedActor(agent.id);
    const look = { agentId: agent.id, displayName: agent.displayName, model: runs.get(agent.id)?.model ?? null, index };
    const movement = state.reducedMotion ? { x: 0, y: 0 } : actor.position;
    const pull = pullForAgent(agent.id, placement, propsByGhost, state);
    const baseX = placement.seat.x + movement.x * placement.scale + pull.x;
    const baseY = placement.seat.y + movement.y * placement.scale + pull.y;
    const squash = combineSquash(
      breathe(actor.pose, timeMs, index, state.reducedMotion),
      pokeSquash(state.reducedMotion ? 1 : pokeProgress(pokes, agent.id, timeMs)),
    );
    const sx = placement.scale * squash.sx;
    const sy = placement.scale * squash.sy;
    const measured = hasAgentGeometry(skin)
      ? skin.measureAgent(look, actor.pose, actor.frame, state.reducedMotion)
      : null;
    const haunted = coverage(field, geometryAt(measured, placement, baseX, baseY, sx, sy).bodyArea);
    const x = baseX + tremble(haunted, timeMs, index, state.reducedMotion) * placement.scale;
    const geometry = geometryAt(measured, placement, x, baseY, sx, sy);
    const eyes = eyePoints(measured, placement, baseX, baseY);
    return [{ placement, actor, look, x, y: baseY, sx, sy, ...geometry, haunted, eyes }];
  });
}

function geometryAt(
  measured: AgentGeometry | null,
  placement: AgentPlacement,
  x: number,
  y: number,
  sx: number,
  sy: number,
): Pick<AgentFrame, 'head' | 'bodyArea' | 'clickArea'> {
  if (measured !== null) {
    const bodyArea = transformRect(measured.bounds, x, y, sx, sy);
    return { bodyArea, clickArea: { ...bodyArea }, head: transformPoint(measured.head, x, y, sx, sy) };
  }
  const offset = { x: x - placement.seat.x, y: y - placement.seat.y };
  return {
    head: { x: placement.head.x + offset.x, y: placement.head.y + offset.y },
    bodyArea: moveRect(placement.protectedArea, offset.x, offset.y),
    clickArea: moveRect(placement.clickArea, offset.x, offset.y),
  };
}

/** Unsquashed eye centers; skins without eye geometry fall back to the head point. */
function eyePoints(measured: AgentGeometry | null, placement: AgentPlacement, x: number, y: number): readonly Point[] {
  if (measured?.eyes !== undefined) {
    return measured.eyes.map((point) => transformPoint(point, x, y, placement.scale, placement.scale));
  }
  if (measured !== null) return [transformPoint(measured.head, x, y, placement.scale, placement.scale)];
  return [{ x: placement.head.x + x - placement.seat.x, y: placement.head.y + y - placement.seat.y }];
}

function transformRect(rect: Rect, x: number, y: number, sx: number, sy: number): Rect {
  return { x: x + rect.x * sx, y: y + rect.y * sy, width: rect.width * sx, height: rect.height * sy };
}

function transformPoint(point: Point, x: number, y: number, sx: number, sy: number): Point {
  return { x: x + point.x * sx, y: y + point.y * sy };
}

function pullForAgent(
  agentId: string,
  placement: AgentPlacement,
  props: ReadonlyMap<string, PropPlacement>,
  state: SceneState,
): { x: number; y: number } {
  const ghost = state.ghosts.find((candidate) => candidate.possesses.includes(agentId));
  if (ghost === undefined) return { x: 0, y: 0 };
  const prop = props.get(ghost.id);
  const spread = state.hauntings.find((haunting) => haunting.ghostId === ghost.id)?.spread ?? 0;
  return possessionPull(placement.seat, prop?.anchor ?? null, spread);
}

function moveRect(rect: Rect, dx: number, dy: number): Rect {
  return { ...rect, x: rect.x + dx, y: rect.y + dy };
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

function drawAgentShadow(context: SkinContext, skin: Skin, frame: AgentFrame): void {
  if (!hasAgentShadow(skin)) return;
  const { row, scale, seat } = frame.placement;
  context.ctx.save();
  if (row === 'back') context.ctx.filter = BACK_ROW_FILTER;
  context.ctx.translate(frame.x, seat.y);
  context.ctx.scale(scale, scale);
  skin.drawAgentShadow(context, frame.look, 0, 0, frame.actor.pose, frame.actor.frame);
  context.ctx.restore();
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
  const label = displayModel(run.model);
  skin.drawBadge(context, glitchBadgeText(label, glitch, look.index + 1), frame.head.x, frame.head.y - 8, Math.max(glitch.active ? 1 : 0, badgeGlitch));
}

/** Draws each row back to front: floor shadows, desks, then characters. */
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
    inRow.forEach((frame) => drawAgentShadow(context, skin, frame));
    inRow.forEach((frame) => drawDesk(context, skin, frame));
    inRow.forEach((frame) => drawActor(context, skin, frame, state, glitch, phase));
  }
}
