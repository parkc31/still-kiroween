import type { Ghost, Haunting, SceneState, Skin, Stage } from '../contracts';
import { stepActors, type ActorState } from './actors';
import { type ExorcismFx, isExorcismCellVisible } from './exorcismFx';
import {
  CELL_DITHER,
  CELL_FULL,
  CELL_NONE,
  CELL_WARN,
  computeField,
  type FieldResult,
  type FieldSource,
} from './field';
import { glitchAt, glitchBadgeText } from './glitch';
import { roundProtectedCorners } from './protection';
import { computeLayout, type AgentPlacement, type Point, type PropPlacement, type SceneLayout } from './layout';
import { silhouetteAt, silhouetteMask, type Silhouette } from './silhouette';
const CELL_SIZE = 4;
const ACTOR_SEED = 0x51ce;
const THREAD_WIDTH = 1.25;
const SCARY_THREAD_WIDTH = 2;
const HAUNT_OVERLAY_ALPHA = 0.72;
const WARN_OVERLAY_ALPHA = 0.28;
export interface RenderFrameOptions {
  state: SceneState;
  /** Caller-owned animation time in milliseconds. */
  elapsedMs: number;
  /** Caller-owned deterministic animation phase. */
  phase: number;
  /** Time since each exorcism began. Effects not included here remain inactive. */
  exorcisms?: readonly ExorcismFx[];
  /** Actor state from the previous frame. Omit for a static first frame. */
  actors?: readonly ActorState[];
  /** Delta since the previous frame, supplied by the controller. */
  deltaMs?: number;
}
export interface RenderFrameResult {
  layout: SceneLayout;
  field: FieldResult;
  actors: readonly ActorState[];
  silhouettes: readonly Silhouette[];
  hauntedRatio: number;
}
/**
 * Renders one deterministic logical scene frame. The caller owns animation
 * time, which keeps the scene testable and independent from wall-clock time.
 */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  options: RenderFrameOptions,
  skin: Skin,
): RenderFrameResult {
  const layout = computeLayout(options.state.agents, options.state.ghosts);
  const effects = new Map((options.exorcisms ?? []).map((effect) => [effect.ghostId, effect]));
  const sources = fieldSources(layout, options.state.ghosts, options.state.hauntings, effects);
  const final = options.state.hauntings.some((haunting) => haunting.final || haunting.spread >= 1);
  const field = computeField({
    sources,
    protectedAreas: layout.agents.map((placement) => placement.protectedArea),
    cellSize: CELL_SIZE,
    phase: options.phase,
    reducedMotion: options.state.reducedMotion,
    final,
  });
  const actors = options.actors ?? stepActors([], options.state.runtimes, options.deltaMs ?? 0, ACTOR_SEED);
  const frameContext = { ctx, t: options.elapsedMs, reducedMotion: options.state.reducedMotion };
  skin.drawBackground(frameContext, 480, 300);
  drawProps(frameContext, layout.props, options.state, effects, skin);
  drawDesks(frameContext, layout.agents, skin);
  drawActors(frameContext, layout.agents, options.state, actors, options.phase, final, skin);
  drawHauntingField(ctx, roundedField(field, layout, sources, options, final), skin, sources, effects);
  const silhouettes = drawSilhouettes(ctx, layout, sources, field, options, skin);
  drawPossessionThreads(ctx, layout, options.state, skin);
  drawSelection(ctx, layout.props, options.state.selectedGhostId, skin);
  return { layout, field, actors, silhouettes, hauntedRatio: field.ratio };
}
function roundedField(
  field: FieldResult,
  layout: SceneLayout,
  sources: readonly FieldSource[],
  options: RenderFrameOptions,
  final: boolean,
): FieldResult {
  if (final || field.ratio === 0 && !sources.some((source) => source.spread > 0)) return field;
  const areas = layout.agents.map((placement) => placement.protectedArea);
  const unprotected = computeField({
    sources,
    protectedAreas: [],
    cellSize: CELL_SIZE,
    phase: options.phase,
    reducedMotion: options.state.reducedMotion,
    final,
  });
  return roundProtectedCorners(field, unprotected, areas);
}
interface RenderSource extends FieldSource {
  ghostId: string;
}
function fieldSources(
  layout: SceneLayout,
  ghosts: readonly Ghost[],
  hauntings: readonly Haunting[],
  effects: ReadonlyMap<string, ExorcismFx>,
): RenderSource[] {
  const spreads = new Map(hauntings.map((haunting) => [haunting.ghostId, haunting.spread]));
  const ghostIds = new Set(ghosts.map((ghost) => ghost.id));
  return layout.props.flatMap((prop): RenderSource[] => {
    if (!ghostIds.has(prop.ghostId) || effects.get(prop.ghostId)?.complete) {
      return [];
    }
    return [{ ghostId: prop.ghostId, x: prop.anchor.x, y: prop.anchor.y, spread: spreads.get(prop.ghostId) ?? 0 }];
  });
}
function drawProps(
  context: { ctx: CanvasRenderingContext2D; t: number; reducedMotion: boolean },
  props: readonly PropPlacement[],
  state: SceneState,
  effects: ReadonlyMap<string, ExorcismFx>,
  skin: Skin,
): void {
  const stages = new Map(state.hauntings.map((haunting) => [haunting.ghostId, haunting.stage]));
  for (const prop of props) {
    const effect = effects.get(prop.ghostId);
    if (!effect?.complete) {
      skin.drawProp(context, prop.kind, prop.anchor.x, prop.anchor.y, stages.get(prop.ghostId) ?? null, effect?.progress ?? 0);
    }
  }
}
function drawDesks(
  context: { ctx: CanvasRenderingContext2D; t: number; reducedMotion: boolean },
  placements: readonly AgentPlacement[],
  skin: Skin,
): void {
  for (const placement of placements) {
    skin.drawDesk(context, placement.desk.x, placement.desk.y);
  }
}
function drawActors(
  context: { ctx: CanvasRenderingContext2D; t: number; reducedMotion: boolean },
  placements: readonly AgentPlacement[],
  state: SceneState,
  actors: readonly ActorState[],
  phase: number,
  final: boolean,
  skin: Skin,
): void {
  const agents = new Map(state.agents.map((agent) => [agent.id, agent]));
  const runs = new Map(state.runtimes.map((runtime) => [runtime.agentId, runtime.run]));
  const possessed = new Set(state.ghosts.flatMap((ghost) => ghost.possesses));
  const glitch = glitchAt({ final, reducedMotion: state.reducedMotion, phase, seed: ACTOR_SEED });
  placements.forEach((placement, index) => {
    const agent = agents.get(placement.agentId);
    if (agent === undefined) {
      return;
    }
    const actor = actors.find((candidate) => candidate.agentId === agent.id) ?? seatedActor(agent.id);
    const run = runs.get(agent.id) ?? null;
    const x = placement.desk.x + actor.position.x;
    const y = placement.desk.y - 18 + actor.position.y;
    const look = { agentId: agent.id, displayName: agent.displayName, model: run?.model ?? null, index };
    drawGlitchedAgent(context, skin, look, x, y, actor, glitch);
    if (actor.pose === 'blocked') {
      skin.drawMiniGhost(context, x + 20, y - 48);
    }
    if (run !== null) {
      const badgeGlitch = possessed.has(agent.id) ? possessionGlitch(phase) : 0;
      const badgeText = glitchBadgeText(run.model, glitch, index + 1);
      skin.drawBadge(context, badgeText, placement.head.x, placement.head.y - 16, Math.max(glitch.active ? 1 : 0, badgeGlitch));
    }
  });
}
function drawGlitchedAgent(
  context: { ctx: CanvasRenderingContext2D; t: number; reducedMotion: boolean },
  skin: Skin,
  look: { agentId: string; displayName: string; model: string | null; index: number },
  x: number,
  y: number,
  actor: ActorState,
  glitch: ReturnType<typeof glitchAt>,
): void {
  if (!glitch.active) {
    skin.drawAgent(context, look, x, y, actor.pose, actor.frame);
    return;
  }
  drawOffsetAgent(context, skin, look, x, y, actor, glitch.redOffset);
  drawOffsetAgent(context, skin, look, x, y, actor, glitch.cyanOffset);
  skin.drawAgent(context, look, x, y, actor.pose, actor.frame);
}
function drawOffsetAgent(
  context: { ctx: CanvasRenderingContext2D; t: number; reducedMotion: boolean },
  skin: Skin,
  look: { agentId: string; displayName: string; model: string | null; index: number },
  x: number,
  y: number,
  actor: ActorState,
  offset: number,
): void {
  context.ctx.save();
  context.ctx.globalAlpha = 0.55;
  context.ctx.translate(offset, 0);
  skin.drawAgent(context, look, x, y, actor.pose, actor.frame);
  context.ctx.restore();
}
function drawHauntingField(
  ctx: CanvasRenderingContext2D,
  field: FieldResult,
  skin: Skin,
  sources: readonly RenderSource[],
  effects: ReadonlyMap<string, ExorcismFx>,
): void {
  const sourceEffects = sources.map((source) => ({ source, effect: effects.get(source.ghostId) }));
  for (let row = 0; row < field.rows; row += 1) {
    for (let column = 0; column < field.columns; column += 1) {
      const cell = field.cells[row * field.columns + column] ?? CELL_NONE;
      if (cell === CELL_NONE || !visibleAfterExorcism(column, row, field, sourceEffects)) {
        continue;
      }
      ctx.save();
      ctx.globalAlpha = cell === CELL_WARN ? WARN_OVERLAY_ALPHA : HAUNT_OVERLAY_ALPHA;
      ctx.fillStyle = colorForCell(cell, skin);
      ctx.fillRect(column * field.cellSize, row * field.cellSize, field.cellSize, field.cellSize);
      ctx.restore();
    }
  }
}
function visibleAfterExorcism(
  column: number,
  row: number,
  field: FieldResult,
  sourceEffects: readonly { source: FieldSource; effect: ExorcismFx | undefined }[],
): boolean {
  return sourceEffects.every(({ source, effect }) => (
    effect === undefined || isExorcismCellVisible(
      { x: (column + 0.5) * field.cellSize, y: (row + 0.5) * field.cellSize },
      source,
      source.spread * Math.hypot(480, 300),
      effect,
    )
  ));
}
function colorForCell(cell: number, skin: Skin): string {
  if (cell === CELL_FULL) {
    return skin.horror.levels[0];
  }
  if (cell === CELL_DITHER) {
    return skin.horror.levels[2];
  }
  return skin.horror.levels[1];
}
function drawSilhouettes(
  ctx: CanvasRenderingContext2D,
  layout: SceneLayout,
  sources: readonly RenderSource[],
  field: FieldResult,
  options: RenderFrameOptions,
  skin: Skin,
): Silhouette[] {
  const propByGhost = new Map(layout.props.map((prop) => [prop.ghostId, prop]));
  const placementByAgent = new Map(layout.agents.map((placement) => [placement.agentId, placement]));
  const ghostById = new Map(options.state.ghosts.map((ghost) => [ghost.id, ghost]));
  return sources.flatMap((source) => {
    const ghost = ghostById.get(source.ghostId);
    const prop = ghost === undefined ? undefined : propByGhost.get(ghost.id);
    const target = ghost === undefined ? null : firstTarget(ghost, placementByAgent);
    if (ghost === undefined || prop === undefined) {
      return [];
    }
    const silhouette = silhouetteAt({ id: ghost.id, position: prop.anchor, spread: source.spread, target }, {
      phase: options.phase,
      reducedMotion: options.state.reducedMotion,
    });
    if (silhouette === null) {
      return [];
    }
    drawMaskedSilhouette(ctx, silhouette, silhouetteMask(silhouette, field), field, skin, options);
    return [silhouette];
  });
}
function firstTarget(ghost: Ghost, placements: ReadonlyMap<string, AgentPlacement>): Point | null {
  const firstId = ghost.possesses[0];
  return firstId === undefined ? null : placements.get(firstId)?.head ?? null;
}
function drawMaskedSilhouette(
  ctx: CanvasRenderingContext2D,
  silhouette: Silhouette,
  mask: Uint8Array,
  field: FieldResult,
  skin: Skin,
  options: RenderFrameOptions,
): void {
  const offscreen = createSilhouetteSurface(ctx);
  if (offscreen !== null) {
    drawSilhouetteOnSurface(offscreen, silhouette, mask, field, skin, options);
    ctx.drawImage(offscreen.canvas, 0, 0);
    return;
  }
  drawSilhouetteWithClip(ctx, silhouette, mask, field, skin, options);
}
function createSilhouetteSurface(ctx: CanvasRenderingContext2D): CanvasRenderingContext2D | null {
  const canvas = (ctx.canvas as HTMLCanvasElement | undefined);
  const surface = canvas?.ownerDocument?.createElement('canvas');
  if (surface === undefined) {
    return null;
  }
  surface.width = 480;
  surface.height = 300;
  return surface.getContext('2d');
}
function drawSilhouetteOnSurface(
  ctx: CanvasRenderingContext2D,
  silhouette: Silhouette,
  mask: Uint8Array,
  field: FieldResult,
  skin: Skin,
  options: RenderFrameOptions,
): void {
  ctx.clearRect(0, 0, 480, 300);
  ctx.globalAlpha = silhouette.visibility;
  skin.drawSilhouette({ ctx, t: options.elapsedMs, reducedMotion: options.state.reducedMotion }, silhouette.position.x, silhouette.position.y, silhouette.scale);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = skin.horror.levels[3];
  drawMaskPath(ctx, mask, field);
  ctx.fill();
  ctx.restore();
}
function drawSilhouetteWithClip(
  ctx: CanvasRenderingContext2D,
  silhouette: Silhouette,
  mask: Uint8Array,
  field: FieldResult,
  skin: Skin,
  options: RenderFrameOptions,
): void {
  ctx.save();
  drawMaskPath(ctx, mask, field);
  ctx.clip();
  ctx.globalAlpha = silhouette.visibility;
  skin.drawSilhouette({ ctx, t: options.elapsedMs, reducedMotion: options.state.reducedMotion }, silhouette.position.x, silhouette.position.y, silhouette.scale);
  ctx.restore();
}
function drawMaskPath(ctx: CanvasRenderingContext2D, mask: Uint8Array, field: FieldResult): void {
  ctx.beginPath();
  mask.forEach((visible, index) => {
    if (visible === 1) {
      const column = index % field.columns;
      const row = Math.floor(index / field.columns);
      ctx.rect(column * field.cellSize, row * field.cellSize, field.cellSize, field.cellSize);
    }
  });
}
function drawPossessionThreads(
  ctx: CanvasRenderingContext2D,
  layout: SceneLayout,
  state: SceneState,
  skin: Skin,
): void {
  const stages = new Map(state.hauntings.map((haunting) => [haunting.ghostId, haunting.stage]));
  const placements = new Map(layout.agents.map((placement) => [placement.agentId, placement]));
  const props = new Map(layout.props.map((prop) => [prop.ghostId, prop]));
  for (const ghost of state.ghosts) {
    const prop = props.get(ghost.id);
    if (prop === undefined) {
      continue;
    }
    for (const agentId of ghost.possesses) {
      const agent = placements.get(agentId);
      if (agent !== undefined) {
        drawThread(ctx, prop.anchor, agent.head, stages.get(ghost.id) ?? 'cute', skin);
      }
    }
  }
}
function drawThread(ctx: CanvasRenderingContext2D, from: Point, to: Point, stage: Stage, skin: Skin): void {
  ctx.save();
  ctx.strokeStyle = skin.horror.accent;
  ctx.globalAlpha = stage === 'scary' ? 1 : 0.5;
  ctx.lineWidth = stage === 'scary' ? SCARY_THREAD_WIDTH : THREAD_WIDTH;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}
function drawSelection(
  ctx: CanvasRenderingContext2D,
  props: readonly PropPlacement[],
  selectedGhostId: string | null,
  skin: Skin,
): void {
  const selected = props.find((prop) => prop.ghostId === selectedGhostId);
  if (selected === undefined) {
    return;
  }
  ctx.save();
  ctx.strokeStyle = skin.horror.accent;
  ctx.lineWidth = THREAD_WIDTH;
  ctx.strokeRect(selected.bounds.x, selected.bounds.y, selected.bounds.width, selected.bounds.height);
  ctx.restore();
}
function seatedActor(agentId: string): ActorState {
  return {
    agentId,
    pose: 'seated',
    position: { x: 0, y: 0 },
    frame: 0,
    elapsedMs: 0,
    runState: null,
  };
}
function possessionGlitch(phase: number): number {
  return Math.floor(Math.max(0, phase)) % 6 === 0 ? 0.35 : 0;
}
