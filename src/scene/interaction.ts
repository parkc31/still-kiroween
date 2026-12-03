import type { SceneState, Stage } from '../contracts';
import type { Point, Rect, SceneLayout } from './layout';

export type HoverTarget =
  | { readonly kind: 'agent'; readonly id: string }
  | { readonly kind: 'prop'; readonly id: string };

export interface Hover {
  readonly target: HoverTarget;
  readonly sinceMs: number;
}

export interface Poke {
  readonly agentId: string;
  readonly startedAtMs: number;
}

export interface Burst {
  readonly ghostId: string;
  readonly origin: Point;
  readonly startedAtMs: number;
}

/** Pointer-driven inputs the controller passes into each frame. */
export interface SceneInteraction {
  readonly hover: Hover | null;
  readonly pokes: readonly Poke[];
  readonly bursts: readonly Burst[];
}

export const NO_INTERACTION: SceneInteraction = { hover: null, pokes: [], bursts: [] };

function inside(point: Point, rect: Rect): boolean {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

export interface BubbleHit {
  readonly ghostId: string;
  readonly bounds: Rect;
}

/** Selected evidence bubbles and props win ties over moving characters. */
export function hitTarget(
  layout: SceneLayout,
  point: Point,
  bubble: BubbleHit | null = null,
): HoverTarget | null {
  if (bubble !== null && inside(point, bubble.bounds)) return { kind: 'prop', id: bubble.ghostId };
  const prop = layout.props.find((candidate) => inside(point, candidate.bounds));
  if (prop !== undefined) return { kind: 'prop', id: prop.ghostId };
  const agent = [...layout.agents].reverse().find((candidate) => inside(point, candidate.clickArea));
  return agent === undefined ? null : { kind: 'agent', id: agent.agentId };
}

export function sameTarget(a: HoverTarget | null, b: HoverTarget | null): boolean {
  return a?.kind === b?.kind && a?.id === b?.id;
}

function basename(path: string): string {
  return path.split('/').pop() ?? path;
}

function capitalize(text: string): string {
  return `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;
}

function agentLines(id: string, state: SceneState): readonly [string, string] | null {
  const agent = state.agents.find((candidate) => candidate.id === id);
  if (agent === undefined) return null;
  const rules = state.ghosts.filter((ghost) => ghost.possesses.includes(id)).map((ghost) => basename(ghost.ruleFile));
  if (rules.length === 0) return [agent.displayName, 'Not directly affected'];
  const more = rules.length > 1 ? ` +${rules.length - 1}` : '';
  return [agent.displayName, `Possessed by ${rules[0]}${more}`];
}

function propLines(id: string, state: SceneState): readonly [string, string] | null {
  const ghost = state.ghosts.find((candidate) => candidate.id === id);
  if (ghost === undefined) return null;
  const stage: Stage = state.hauntings.find((haunting) => haunting.ghostId === id)?.stage ?? 'cute';
  return [basename(ghost.ruleFile), `${capitalize(stage)} · ${ghost.kind}`];
}

/** Evidence copy for a selected prop. It extends the hover copy with an action line. */
export function selectedGhostLines(
  id: string,
  state: SceneState,
): readonly [string, string, string, 'Click again to exorcise'] | null {
  const ghost = state.ghosts.find((candidate) => candidate.id === id);
  if (ghost === undefined) return null;
  const evidence = ghost.evidence[0];
  const location = `${basename(ghost.ruleFile)}:${evidence?.line ?? '—'}`;
  const summary = evidence?.message ?? evidence?.excerpt ?? 'Ghost evidence detected.';
  const [firstEvidenceLine, secondEvidenceLine] = wrapEvidence(summary);
  return [location, firstEvidenceLine, secondEvidenceLine, 'Click again to exorcise'];
}

const SINGLE_EVIDENCE_LINE_LIMIT = 36;

function wrapEvidence(text: string): readonly [string, string] {
  if (text.length <= SINGLE_EVIDENCE_LINE_LIMIT) return [text, ''];
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return [text, ''];
  const candidates = words.slice(1).map((_, index) => {
    const split = index + 1;
    const first = words.slice(0, split).join(' ');
    const second = words.slice(split).join(' ');
    return { first, second, imbalance: Math.abs(first.length - second.length) };
  });
  const best = [...candidates].sort((first, second) => first.imbalance - second.imbalance)[0];
  return best === undefined ? [text, ''] : [best.first, best.second];
}

/** Two short English lines describing the hovered thing, taken only from scan results. */
export function bubbleLines(target: HoverTarget, state: SceneState): readonly [string, string] | null {
  return target.kind === 'agent' ? agentLines(target.id, state) : propLines(target.id, state);
}
