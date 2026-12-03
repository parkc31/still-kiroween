import { SCENE_WIDTH, type SceneState, type Skin, type SkinContext } from '../contracts';
import type { AgentFrame } from './actorLayer';
import { displayModel } from './displayModel';

export const BADGE_HEIGHT = 14;
/** The badge's top edge sits this far above the character's head point. */
export const BADGE_RAISE = 8;
/** Width used when the skin cannot measure its badge (the placeholder pill is 56 wide). */
const FALLBACK_BADGE_WIDTH = 56;
/** Skins truncate longer labels themselves, which would cut the model name off. */
const MAX_BADGE_CHARACTERS = 24;
const BADGE_SEPARATOR = ' · ';
const NEIGHBOR_MARGIN = 2;
const EDGE_MARGIN = 2;
export const STATUS_SIZE = 11;
/** A dormant possession shows as a small dot, so it gets a narrow slot. */
export const DORMANT_STATUS_SIZE = 5;
export const STATUS_GAP = 2;
export const STATUS_BADGE_GAP = 3;
const POSSESSION_GLITCH = 0.35;
const POSSESSION_GLITCH_PERIOD = 6;

/** One fitted badge in scene coordinates: centered on `x`, top edge at `y`. */
export interface AgentBadge {
  readonly agentId: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

export type BadgeMeasure = (text: string) => number;

/** Optional skin hook: the exact width the skin will draw for a badge label. */
export interface BadgeMeasureSkin extends Skin {
  measureBadge(c: SkinContext, text: string): number;
}

function hasBadgeMeasure(skin: Skin): skin is BadgeMeasureSkin {
  return typeof (skin as Partial<BadgeMeasureSkin>).measureBadge === 'function';
}

export function badgeMeasure(skin: Skin, context: SkinContext): BadgeMeasure {
  if (!hasBadgeMeasure(skin)) return () => FALLBACK_BADGE_WIDTH;
  return (text) => skin.measureBadge(context, text);
}

/** Vertical center shared by the badge and the status markers beside it. */
export function badgeCenterY(head: { readonly y: number }): number {
  return head.y - BADGE_RAISE + BADGE_HEIGHT / 2;
}

/** Width of a row of status markers laid out with `STATUS_GAP` between them. */
export function statusGroupWidth(widths: readonly number[]): number {
  return widths.reduce((total, width) => total + width, 0) + Math.max(0, widths.length - 1) * STATUS_GAP;
}

/**
 * Marker widths for one agent, left to right: the possession marker (a small dot while the ghost
 * is dormant) or the healthy marker, then a working marker for possessed agents that are working.
 */
export function statusMarkerWidths(agentId: string, state: SceneState): readonly number[] {
  const possessed = state.ghosts.some((ghost) => ghost.possesses.includes(agentId));
  if (!possessed) return [STATUS_SIZE];
  const first = possessingGhostSpreads(agentId, state) ? STATUS_SIZE : DORMANT_STATUS_SIZE;
  const working = state.runtimes.find((runtime) => runtime.agentId === agentId)?.run?.state === 'working';
  return working ? [first, STATUS_SIZE] : [first];
}

function possessingGhostSpreads(agentId: string, state: SceneState): boolean {
  const ghostIds = new Set(state.ghosts.filter((ghost) => ghost.possesses.includes(agentId)).map((ghost) => ghost.id));
  return state.hauntings.some((haunting) => ghostIds.has(haunting.ghostId) && haunting.spread > 0);
}

/** Badges flicker only once a ghost possessing this agent has started to spread. */
export function badgeGlitchAmount(agentId: string, state: SceneState, phase: number): number {
  if (!possessingGhostSpreads(agentId, state)) return 0;
  return Math.floor(Math.max(0, phase)) % POSSESSION_GLITCH_PERIOD === 0 ? POSSESSION_GLITCH : 0;
}

/**
 * Fits "Name · Model" badges for agents with an active run. The badge and its status markers
 * form one tag centered on the head, and each tag stays inside the half-way points to its row
 * neighbors, so tags never overlap. Long names are shortened before the model is dropped.
 */
export function agentBadges(
  frames: readonly AgentFrame[],
  state: SceneState,
  measure: BadgeMeasure,
): ReadonlyMap<string, AgentBadge> {
  const runs = new Map(state.runtimes.map((runtime) => [runtime.agentId, runtime.run]));
  const badges = new Map<string, AgentBadge>();
  for (const frame of frames) {
    const run = runs.get(frame.look.agentId) ?? null;
    if (run === null) continue;
    const markerRoom = STATUS_BADGE_GAP + statusGroupWidth(statusMarkerWidths(frame.look.agentId, state));
    const maxWidth = Math.max(0, tagRoom(frame, frames) - markerRoom);
    const fitted = fitBadgeText(frame.look.displayName, displayModel(run.model), maxWidth, measure);
    badges.set(frame.look.agentId, {
      agentId: frame.look.agentId,
      ...fitted,
      x: frame.head.x - markerRoom / 2,
      y: frame.head.y - BADGE_RAISE,
    });
  }
  return badges;
}

/** Widest tag that can be centered on this head without crossing a neighbor's half-way point. */
function tagRoom(frame: AgentFrame, frames: readonly AgentFrame[]): number {
  const row = frames.filter((other) => other.placement.row === frame.placement.row && other !== frame);
  const left = row.filter((other) => other.head.x <= frame.head.x).map((other) => other.head.x);
  const right = row.filter((other) => other.head.x > frame.head.x).map((other) => other.head.x);
  const leftRoom = left.length === 0
    ? frame.head.x - EDGE_MARGIN
    : (frame.head.x - Math.max(...left)) / 2 - NEIGHBOR_MARGIN;
  const rightRoom = right.length === 0
    ? SCENE_WIDTH - EDGE_MARGIN - frame.head.x
    : (Math.min(...right) - frame.head.x) / 2 - NEIGHBOR_MARGIN;
  return 2 * Math.min(leftRoom, rightRoom);
}

function fits(text: string, maxWidth: number, measure: BadgeMeasure): boolean {
  return Array.from(text).length <= MAX_BADGE_CHARACTERS && measure(text) <= maxWidth;
}

export function fitBadgeText(
  name: string,
  model: string,
  maxWidth: number,
  measure: BadgeMeasure,
): { readonly text: string; readonly width: number } {
  const suffix = `${BADGE_SEPARATOR}${model}`;
  const characters = Array.from(name.trim().replace(/\s+/gu, ' '));
  for (let length = characters.length; length > 0; length -= 1) {
    const shortened = length === characters.length ? characters.join('') : `${characters.slice(0, length).join('').trimEnd()}…`;
    const text = `${shortened}${suffix}`;
    if (fits(text, maxWidth, measure)) return { text, width: measure(text) };
  }
  return { text: model, width: measure(model) };
}
