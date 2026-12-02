import type { AgentLook, AgentPose, SceneState, Skin, SkinContext } from '../contracts';
import { seatedActor, type ActorState } from './actors';
import { CELL_NONE, type FieldResult } from './field';
import type { AgentPlacement } from './layout';

export interface HauntedLayerSkin extends Skin {
  drawHauntedAgent(c: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number): void;
}

interface GlitchOffsets {
  readonly active: boolean;
  readonly redOffset: number;
  readonly cyanOffset: number;
}

interface HauntedLayerOptions {
  readonly context: SkinContext;
  readonly field: FieldResult;
  readonly placements: readonly AgentPlacement[];
  readonly state: SceneState;
  readonly actors: readonly ActorState[];
  readonly skin: Skin;
  readonly glitch: GlitchOffsets;
  readonly isCellVisible: (column: number, row: number) => boolean;
}

function isHauntedLayerSkin(skin: Skin): skin is HauntedLayerSkin {
  return typeof (skin as Partial<HauntedLayerSkin>).drawHauntedAgent === 'function';
}

function clipHauntedCells(
  ctx: CanvasRenderingContext2D,
  field: FieldResult,
  isCellVisible: HauntedLayerOptions['isCellVisible'],
): void {
  ctx.beginPath();
  for (let row = 0; row < field.rows; row += 1) {
    let runStart = -1;
    for (let column = 0; column <= field.columns; column += 1) {
      const visible = column < field.columns && isCellVisible(column, row);
      if (visible && runStart < 0) runStart = column;
      if (!visible && runStart >= 0) {
        ctx.rect(runStart * field.cellSize, row * field.cellSize, (column - runStart) * field.cellSize, field.cellSize);
        runStart = -1;
      }
    }
  }
  ctx.clip();
}

function areaHasHaunting(field: FieldResult, placement: AgentPlacement): boolean {
  const area = placement.protectedArea;
  const firstColumn = Math.floor(area.x / field.cellSize);
  const lastColumn = Math.min(field.columns - 1, Math.ceil((area.x + area.width) / field.cellSize));
  const firstRow = Math.floor(area.y / field.cellSize);
  const lastRow = Math.min(field.rows - 1, Math.ceil((area.y + area.height) / field.cellSize));
  for (let row = firstRow; row <= lastRow; row += 1) {
    for (let column = firstColumn; column <= lastColumn; column += 1) {
      if ((field.cells[row * field.columns + column] ?? CELL_NONE) !== CELL_NONE) return true;
    }
  }
  return false;
}

function drawAgent(
  context: SkinContext,
  skin: HauntedLayerSkin,
  look: AgentLook,
  x: number,
  y: number,
  actor: ActorState,
  glitch: GlitchOffsets,
): void {
  const draw = () => skin.drawHauntedAgent(context, look, x, y, actor.pose, actor.frame);
  if (!glitch.active) {
    draw();
    return;
  }
  for (const offset of [glitch.redOffset, glitch.cyanOffset]) {
    context.ctx.save();
    context.ctx.globalAlpha = 0.55;
    context.ctx.translate(offset, 0);
    draw();
    context.ctx.restore();
  }
  draw();
}

/** Clips pixel-aligned horror mascots to the visible contaminated cell runs. */
export function drawHauntedActorLayer(options: HauntedLayerOptions): void {
  const { context, field, placements, state, actors, skin, glitch, isCellVisible } = options;
  if (!isHauntedLayerSkin(skin) || !field.cells.some((cell) => cell !== CELL_NONE)) return;
  const agents = new Map(state.agents.map((agent) => [agent.id, agent]));
  const runs = new Map(state.runtimes.map((runtime) => [runtime.agentId, runtime.run]));
  context.ctx.save();
  clipHauntedCells(context.ctx, field, isCellVisible);
  placements.forEach((placement, index) => {
    if (!areaHasHaunting(field, placement)) return;
    const agent = agents.get(placement.agentId);
    if (agent === undefined) return;
    const actor = actors.find((candidate) => candidate.agentId === agent.id) ?? seatedActor(agent.id);
    const run = runs.get(agent.id) ?? null;
    const look = { agentId: agent.id, displayName: agent.displayName, model: run?.model ?? null, index };
    drawAgent(context, skin, look, placement.desk.x + actor.position.x, placement.desk.y - 18 + actor.position.y, actor, glitch);
  });
  context.ctx.restore();
  context.ctx.beginPath();
}
