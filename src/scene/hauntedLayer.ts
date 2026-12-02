import type { AgentLook, AgentPose, Skin, SkinContext } from '../contracts';
import { drawGlitched, withAgentFrame, type AgentFrame } from './actorLayer';
import { CELL_NONE, type FieldResult } from './field';
import type { glitchAt } from './glitch';

export interface HauntedLayerSkin extends Skin {
  drawHauntedAgent(c: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number): void;
}

interface HauntedLayerOptions {
  readonly context: SkinContext;
  readonly field: FieldResult;
  readonly frames: readonly AgentFrame[];
  readonly skin: Skin;
  readonly glitch: ReturnType<typeof glitchAt>;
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

/**
 * Clips pixel-aligned horror mascots to the visible contaminated cell runs.
 * Uses the same per-character frames as the healthy layer so the two stay aligned.
 */
export function drawHauntedActorLayer(options: HauntedLayerOptions): void {
  const { context, field, frames, skin, glitch, isCellVisible } = options;
  if (!isHauntedLayerSkin(skin) || !field.cells.some((cell) => cell !== CELL_NONE)) return;
  const touched = frames.filter((frame) => frame.haunted > 0);
  if (touched.length === 0) return;
  context.ctx.save();
  clipHauntedCells(context.ctx, field, isCellVisible);
  for (const frame of touched) {
    withAgentFrame(context.ctx, frame, () => drawGlitched(context.ctx, glitch, () => {
      skin.drawHauntedAgent(context, frame.look, 0, 0, frame.actor.pose, frame.actor.frame);
    }));
  }
  context.ctx.restore();
  context.ctx.beginPath();
}
