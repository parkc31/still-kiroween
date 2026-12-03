import type { AgentRuntime, Ghost, Haunting, SceneState, Skin, Stage } from '../contracts';
import { drawAgentStatuses, drawGhostLabels, drawSelectedGhostBubble, selectedGhostBubble } from './annotations';
import { ACTOR_SEED, agentFrames, drawActorRows, type AgentFrame } from './actorLayer';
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
import { glitchAt } from './glitch';
import { drawHauntedActorLayer } from './hauntedLayer';
import { drawHorrorDither } from './horrorDither';
import { NO_INTERACTION, type SceneInteraction } from './interaction';
import { computeLayout, type AgentPlacement, type Point, type PropPlacement, type Rect, type SceneLayout } from './layout';
import { applyShake, drawBursts, drawHoverBubble, drawProps, frameShake } from './overlay';
import { silhouetteAt, silhouetteMask, type Silhouette } from './silhouette';
const CELL_SIZE = 4;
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
  /** Pointer hover, click pokes, and exorcism bursts. Omit for no interaction. */
  interaction?: SceneInteraction;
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
  const actors = stepActors(
    options.actors ?? [],
    completeRuntimes(options.state),
    options.deltaMs ?? 0,
    ACTOR_SEED,
  );
  const field = computeField({
    sources,
    protectedAreas: unaffectedAreas(layout, options.state),
    cellSize: CELL_SIZE,
    phase: options.phase,
    reducedMotion: options.state.reducedMotion,
    final,
  });
  const interaction = options.interaction ?? NO_INTERACTION;
  const frameContext = { ctx, t: options.elapsedMs, reducedMotion: options.state.reducedMotion };
  const glitch = glitchAt({ final, reducedMotion: options.state.reducedMotion, phase: options.phase, seed: ACTOR_SEED });
  const frames = agentFrames({
    placements: layout.agents,
    props: layout.props,
    state: options.state,
    actors,
    field,
    timeMs: options.elapsedMs,
    pokes: interaction.pokes,
  });
  const sourceEffects = sources.map((source) => ({ source, effect: effects.get(source.ghostId) }));
  ctx.save();
  applyShake(ctx, frameShake(interaction.bursts, options.elapsedMs, options.state.reducedMotion), 480, 300);
  skin.drawBackground(frameContext, 480, 300);
  drawProps(frameContext, layout.props, options.state, effects, skin, interaction.hover);
  drawActorRows(frameContext, frames, options.state, skin, glitch, options.phase);
  drawHauntedActorLayer({
    context: frameContext,
    field,
    frames,
    skin,
    glitch,
    isCellVisible: (column, row) => {
      const cell = field.cells[row * field.columns + column] ?? CELL_NONE;
      return cell !== CELL_NONE && visibleAfterExorcism(column, row, field, sourceEffects);
    },
  });
  const silhouettes = drawSilhouettes(ctx, layout, sources, field, options, skin);
  drawHauntingField(ctx, field, skin, sources, effects, options.elapsedMs);
  drawPossessionThreads(ctx, layout, frames, options.state, skin);
  drawSelection(ctx, layout.props, options.state.selectedGhostId, skin);
  drawGhostLabels(ctx, layout, options.state, skin);
  drawAgentStatuses(ctx, frames, options.state, skin);
  drawBursts(ctx, interaction.bursts, options.elapsedMs, options.state.reducedMotion);
  ctx.restore();
  const interactiveLayout = layoutWithMovingAgents(layout, frames);
  drawHoverBubble(frameContext, interaction, interactiveLayout, options.state, 480);
  drawSelectedGhostBubble(ctx, selectedGhostBubble(interactiveLayout, options.state), skin);
  return { layout: interactiveLayout, field, actors, silhouettes, hauntedRatio: field.ratio };
}

function completeRuntimes(state: SceneState): AgentRuntime[] {
  const byAgent = new Map(state.runtimes.map((runtime) => [runtime.agentId, runtime]));
  return state.agents.map((agent) => byAgent.get(agent.id) ?? { agentId: agent.id, run: null });
}

function unaffectedAreas(layout: SceneLayout, state: SceneState): Rect[] {
  const possessed = new Set(state.ghosts.flatMap((ghost) => ghost.possesses));
  return layout.agents
    .filter((placement) => !possessed.has(placement.agentId))
    .map((placement) => expandRect(placement.protectedArea, 26));
}

function expandRect(rect: Rect, margin: number): Rect {
  const x = Math.max(0, rect.x - margin);
  const y = Math.max(0, rect.y - margin);
  const right = Math.min(480, rect.x + rect.width + margin);
  const bottom = Math.min(300, rect.y + rect.height + margin);
  return { x, y, width: right - x, height: bottom - y };
}

function layoutWithMovingAgents(layout: SceneLayout, frames: readonly AgentFrame[]): SceneLayout {
  const byAgent = new Map(frames.map((frame) => [frame.look.agentId, frame]));
  return {
    ...layout,
    agents: layout.agents.map((placement) => {
      const frame = byAgent.get(placement.agentId);
      return frame === undefined ? placement : {
        ...placement,
        head: { ...frame.head },
        protectedArea: { ...frame.bodyArea },
        clickArea: { ...frame.clickArea },
      };
    }),
  };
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
function drawHauntingField(
  ctx: CanvasRenderingContext2D,
  field: FieldResult,
  skin: Skin,
  sources: readonly RenderSource[],
  effects: ReadonlyMap<string, ExorcismFx>,
  elapsedMs: number,
): void {
  if (!field.cells.some((cell) => cell !== CELL_NONE)) return;
  const sourceEffects = sources.map((source) => ({ source, effect: effects.get(source.ghostId) }));
  const hasActiveExorcism = sourceEffects.some(({ effect }) => effect !== undefined);
  const rendered = drawHorrorDither(ctx, {
    field,
    horror: skin.horror,
    elapsedMs,
    hauntKey: sources.map((source) => `${source.ghostId}:${source.spread}`).join('|'),
    isCellVisible: hasActiveExorcism
      ? (column, row) => visibleAfterExorcism(column, row, field, sourceEffects)
      : undefined,
  });
  if (rendered) return;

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
  frames: readonly AgentFrame[],
  state: SceneState,
  skin: Skin,
): void {
  const stages = new Map(state.hauntings.map((haunting) => [haunting.ghostId, haunting.stage]));
  const heads = new Map(frames.map((frame) => [frame.look.agentId, frame.head]));
  const props = new Map(layout.props.map((prop) => [prop.ghostId, prop]));
  for (const ghost of state.ghosts) {
    const prop = props.get(ghost.id);
    if (prop === undefined) {
      continue;
    }
    for (const agentId of ghost.possesses) {
      const head = heads.get(agentId);
      if (head !== undefined) {
        drawThread(ctx, prop.anchor, head, stages.get(ghost.id) ?? 'cute', skin);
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
