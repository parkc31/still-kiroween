import type { SceneState, Skin, SkinContext } from '../contracts';
import type { ExorcismFx } from './exorcismFx';
import { bubbleLines, type Burst, type Hover, type SceneInteraction } from './interaction';
import type { PropPlacement, SceneLayout } from './layout';
import { burstParticles, hashSeed, hoverProgress, propSway, shakeOffset, type Particle } from './motion';

/** Props pivot from a wall hook while their visual center stays on the layout anchor. */
const PROP_PIVOT_Y = 36;
const PROP_CENTER_Y = 0;
const PROP_HOVER_GROWTH = 0.12;
const BUBBLE_PADDING = 5;
const BUBBLE_GAP = 10;
const PARTICLE_COLORS: Readonly<Record<Particle['hue'], string>> = {
  gold: '#ffe08a',
  white: '#fffaf0',
  mint: '#9ff5cf',
};

function hoverScale(hover: Hover | null, id: string, timeMs: number, reducedMotion: boolean): number {
  if (hover === null || hover.target.kind !== 'prop' || hover.target.id !== id) return 1;
  return 1 + PROP_HOVER_GROWTH * hoverProgress(hover.sinceMs, timeMs, reducedMotion);
}

function drawProp(context: SkinContext, skin: Skin, prop: PropPlacement, index: number, state: SceneState, effect: ExorcismFx | undefined, hover: Hover | null): void {
  const { ctx } = context;
  const { x, y } = prop.anchor;
  const stage = state.hauntings.find((haunting) => haunting.ghostId === prop.ghostId)?.stage ?? null;
  const scale = hoverScale(hover, prop.ghostId, context.t, context.reducedMotion);
  ctx.save();
  ctx.translate(x, y - PROP_PIVOT_Y);
  ctx.rotate(propSway(stage, context.t, index, context.reducedMotion));
  ctx.translate(0, PROP_PIVOT_Y - PROP_CENTER_Y);
  ctx.scale(scale, scale);
  ctx.translate(-x, -(y - PROP_CENTER_Y));
  skin.drawProp(context, prop.kind, x, y, stage, effect?.progress ?? 0);
  ctx.restore();
}

/** Haunted props swing on their hook; the hovered prop pops up a little. */
export function drawProps(
  context: SkinContext,
  props: readonly PropPlacement[],
  state: SceneState,
  effects: ReadonlyMap<string, ExorcismFx>,
  skin: Skin,
  hover: Hover | null,
): void {
  props.forEach((prop, index) => {
    const effect = effects.get(prop.ghostId);
    if (!effect?.complete) drawProp(context, skin, prop, index, state, effect, hover);
  });
}

/** Sum of every active exorcism's camera shake. */
export function frameShake(bursts: readonly Burst[], timeMs: number, reducedMotion: boolean): { x: number; y: number } {
  return bursts.reduce((total, burst) => {
    const offset = shakeOffset(timeMs - burst.startedAtMs, reducedMotion);
    return { x: total.x + offset.x, y: total.y + offset.y };
  }, { x: 0, y: 0 });
}

/** Offsets the whole frame; scales up a touch so the shaken edge never shows a gap. */
export function applyShake(ctx: CanvasRenderingContext2D, shake: { x: number; y: number }, width: number, height: number): void {
  if (shake.x === 0 && shake.y === 0) return;
  const margin = Math.max(Math.abs(shake.x), Math.abs(shake.y)) + 1;
  const zoom = 1 + (margin * 2) / Math.min(width, height);
  ctx.translate(width / 2 + shake.x, height / 2 + shake.y);
  ctx.scale(zoom, zoom);
  ctx.translate(-width / 2, -height / 2);
}

function drawSparkle(ctx: CanvasRenderingContext2D, particle: Particle): void {
  const { x, y, size } = particle;
  ctx.beginPath();
  ctx.moveTo(x, y - size * 2);
  ctx.lineTo(x + size * 0.5, y - size * 0.5);
  ctx.lineTo(x + size * 2, y);
  ctx.lineTo(x + size * 0.5, y + size * 0.5);
  ctx.lineTo(x, y + size * 2);
  ctx.lineTo(x - size * 0.5, y + size * 0.5);
  ctx.lineTo(x - size * 2, y);
  ctx.lineTo(x - size * 0.5, y - size * 0.5);
  ctx.closePath();
  ctx.fill();
}

/** Christmas sparkles that fly out of an exorcised prop. */
export function drawBursts(ctx: CanvasRenderingContext2D, bursts: readonly Burst[], timeMs: number, reducedMotion: boolean): void {
  if (reducedMotion) return;
  for (const burst of bursts) {
    for (const particle of burstParticles(hashSeed(burst.ghostId), burst.origin, timeMs - burst.startedAtMs)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = particle.alpha * 0.55;
      const halo = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, particle.size * 4);
      halo.addColorStop(0, PARTICLE_COLORS[particle.hue]);
      halo.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(particle.x - particle.size * 4, particle.y - particle.size * 4, particle.size * 8, particle.size * 8);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = PARTICLE_COLORS[particle.hue];
      drawSparkle(ctx, particle);
      ctx.restore();
    }
  }
}

function hoverAnchor(hover: Hover, layout: SceneLayout): { x: number; y: number } | null {
  if (hover.target.kind === 'prop') {
    const prop = layout.props.find((candidate) => candidate.ghostId === hover.target.id);
    return prop === undefined ? null : { x: prop.anchor.x, y: prop.bounds.y + prop.bounds.height + BUBBLE_GAP };
  }
  const agent = layout.agents.find((candidate) => candidate.agentId === hover.target.id);
  return agent === undefined ? null : { x: agent.head.x, y: agent.head.y - BUBBLE_GAP };
}

function bubbleShape(ctx: CanvasRenderingContext2D, left: number, top: number, width: number, height: number, tipX: number, pointsDown: boolean): void {
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, 6);
  const tipY = pointsDown ? top + height + 5 : top - 5;
  const baseY = pointsDown ? top + height : top;
  ctx.moveTo(tipX - 4, baseY);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(tipX + 4, baseY);
  ctx.closePath();
}

/** Speech bubble for the hovered character or prop, kept inside the scene. */
export function drawHoverBubble(context: SkinContext, interaction: SceneInteraction, layout: SceneLayout, state: SceneState, width: number): void {
  const { hover } = interaction;
  if (hover === null) return;
  if (hover.target.kind === 'prop' && hover.target.id === state.selectedGhostId) return;
  const lines = bubbleLines(hover.target, state);
  const anchor = hoverAnchor(hover, layout);
  if (lines === null || anchor === null) return;
  const { ctx } = context;
  const pop = hoverProgress(hover.sinceMs, context.t, context.reducedMotion);
  ctx.save();
  ctx.font = '700 10px system-ui, sans-serif';
  const titleWidth = ctx.measureText(lines[0]).width;
  ctx.font = '600 9px system-ui, sans-serif';
  const bodyWidth = ctx.measureText(lines[1]).width;
  const boxWidth = Math.max(titleWidth, bodyWidth) + BUBBLE_PADDING * 2;
  const boxHeight = 30;
  const pointsDown = hover.target.kind === 'agent';
  const top = pointsDown ? anchor.y - boxHeight - 5 : anchor.y;
  const left = Math.min(width - boxWidth - 4, Math.max(4, anchor.x - boxWidth / 2));
  ctx.translate(anchor.x, anchor.y);
  ctx.scale(pop, pop);
  ctx.translate(-anchor.x, -anchor.y);
  ctx.fillStyle = 'rgba(255, 248, 232, 0.96)';
  ctx.strokeStyle = 'rgba(70, 40, 56, 0.55)';
  ctx.lineWidth = 1;
  bubbleShape(ctx, left, top, boxWidth, boxHeight, Math.min(left + boxWidth - 8, Math.max(left + 8, anchor.x)), pointsDown);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3b2433';
  ctx.textBaseline = 'top';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText(lines[0], left + BUBBLE_PADDING, top + 4);
  ctx.fillStyle = lines[1] === 'Not directly affected' ? '#2f6b45' : '#8f1420';
  ctx.font = '600 9px system-ui, sans-serif';
  ctx.fillText(lines[1], left + BUBBLE_PADDING, top + 16);
  ctx.restore();
}
