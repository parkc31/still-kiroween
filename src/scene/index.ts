import {
  SCENE_HEIGHT,
  SCENE_WIDTH,
  type SceneHandle,
  type SceneState,
  type Skin,
} from '../contracts';
import { selectedGhostBubble } from './annotations';
import { exorcismAt, type ExorcismFx } from './exorcismFx';
import { hitTarget, sameTarget, type Burst, type Hover, type HoverTarget, type Poke } from './interaction';
import { computeLayout, type SceneLayout } from './layout';
import { BURST_DURATION_MS, POKE_DURATION_MS } from './motion';
import { renderFrame, type RenderFrameResult } from './render';
import { placeholderSkin } from './skins/placeholder';

const FRAME_PHASE_MS = 250;
const MAX_FRAME_DELTA_MS = 100;
/** Keep the visual pass within one display refresh while avoiding duplicate rAF timestamps. */
const MIN_FRAME_INTERVAL_MS = 1000 / 60 - 2;

export interface CanvasBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ClientPoint {
  clientX: number;
  clientY: number;
}

export interface ScenePoint {
  x: number;
  y: number;
}

interface AnimationScheduler {
  requestAnimationFrame(callback: FrameRequestCallback): number;
  cancelAnimationFrame(handle: number): void;
}

interface ExorcismStart {
  ghostId: string;
  startedAtMs: number;
}

/**
 * Converts a pointer from the canvas's displayed size into its fixed logical
 * scene coordinates. Invalid bounds cannot identify an interactive target.
 */
export function clientPointToScenePoint(
  point: ClientPoint,
  bounds: CanvasBounds,
): ScenePoint | null {
  if (!isUsableBounds(bounds) || !isFinitePoint(point)) {
    return null;
  }

  return {
    x: ((point.clientX - bounds.left) / bounds.width) * SCENE_WIDTH,
    y: ((point.clientY - bounds.top) / bounds.height) * SCENE_HEIGHT,
  };
}

/** Creates and starts a self-contained animated scene controller. */
export function createScene(canvas: HTMLCanvasElement, skin: Skin = placeholderSkin): SceneHandle {
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Still Kiroween needs a 2D canvas context.');
  }
  const renderingContext: CanvasRenderingContext2D = context;

  const document = canvas.ownerDocument;
  const scheduler = animationScheduler(document);
  let state = emptySceneState();
  let interactiveLayout = renderLayout(state);
  let actors: RenderFrameResult['actors'] = [];
  let exorcisms: readonly ExorcismStart[] = [];
  let stats = { hauntedRatio: 0 };
  let startedAtMs: number | null = null;
  let previousFrameMs: number | null = null;
  let frameHandle: number | null = null;
  let destroyed = false;
  let ghostClick: ((ghostId: string) => void) | null = null;
  let agentClick: ((agentId: string) => void) | null = null;
  let hover: Hover | null = null;
  let pokes: readonly Poke[] = [];
  let bursts: readonly Burst[] = [];
  let lastRenderMs: number | null = null;

  function nowElapsed(): number {
    return elapsedSinceStart(previousFrameMs ?? 0, startedAtMs);
  }

  function render(timestampMs: number): void {
    resizeCanvas(canvas, renderingContext);
    const elapsedMs = elapsedSinceStart(timestampMs, startedAtMs);
    startedAtMs ??= timestampMs;
    const result = renderFrame(renderingContext, {
      state,
      elapsedMs,
      phase: Math.floor(elapsedMs / FRAME_PHASE_MS),
      deltaMs: frameDelta(timestampMs, previousFrameMs),
      actors,
      exorcisms: activeExorcisms(exorcisms, elapsedMs),
      interaction: { hover, pokes, bursts },
    }, skin);
    pokes = pokes.filter((poke) => elapsedMs - poke.startedAtMs < POKE_DURATION_MS);
    bursts = bursts.filter((burst) => elapsedMs - burst.startedAtMs < BURST_DURATION_MS);
    actors = result.actors;
    interactiveLayout = result.layout;
    stats = { hauntedRatio: result.hauntedRatio };
    previousFrameMs = timestampMs;
  }

  function scheduleFrame(): void {
    if (destroyed || document.hidden || frameHandle !== null) {
      return;
    }
    frameHandle = scheduler.requestAnimationFrame((timestampMs) => {
      frameHandle = null;
      if (lastRenderMs === null || timestampMs - lastRenderMs >= MIN_FRAME_INTERVAL_MS) {
        lastRenderMs = timestampMs;
        render(timestampMs);
      }
      scheduleFrame();
    });
  }

  function handleVisibilityChange(): void {
    if (document.hidden) {
      cancelFrame();
      previousFrameMs = null;
      lastRenderMs = null;
      return;
    }
    scheduleFrame();
  }

  function targetAt(event: MouseEvent): HoverTarget | null {
    const point = clientPointToScenePoint(event, canvas.getBoundingClientRect());
    return point === null ? null : hitTarget(interactiveLayout, point, selectedGhostBubble(interactiveLayout, state));
  }

  function setHover(target: HoverTarget | null): void {
    if (sameTarget(target, hover?.target ?? null)) return;
    hover = target === null ? null : { target, sinceMs: nowElapsed() };
    canvas.style.cursor = target === null ? '' : 'pointer';
  }

  function handlePointerMove(event: MouseEvent): void {
    setHover(targetAt(event));
  }

  function handlePointerLeave(): void {
    setHover(null);
  }

  function handleClick(event: MouseEvent): void {
    const target = targetAt(event);
    if (target?.kind === 'prop') {
      ghostClick?.(target.id);
      return;
    }
    if (target?.kind === 'agent') {
      pokes = [...pokes, { agentId: target.id, startedAtMs: nowElapsed() }];
      agentClick?.(target.id);
    }
  }

  function cancelFrame(): void {
    if (frameHandle !== null) {
      scheduler.cancelAnimationFrame(frameHandle);
      frameHandle = null;
    }
  }

  canvas.addEventListener('click', handleClick);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  render(0);
  scheduleFrame();

  return {
    update(nextState): void {
      bursts = [...bursts, ...newBursts(state, nextState, nowElapsed())];
      state = copyState(nextState);
      exorcisms = updateExorcisms(exorcisms, state.exorcised, elapsedSinceStart(previousFrameMs ?? 0, startedAtMs));
      render(previousFrameMs ?? 0);
    },
    onGhostClick(callback): void {
      ghostClick = callback;
    },
    onAgentClick(callback): void {
      agentClick = callback;
    },
    getStats() {
      return { ...stats };
    },
    destroy(): void {
      if (destroyed) {
        return;
      }
      destroyed = true;
      cancelFrame();
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    },
  };
}

function emptySceneState(): SceneState {
  return {
    agents: [],
    runtimes: [],
    ghosts: [],
    hauntings: [],
    exorcised: [],
    selectedGhostId: null,
    reducedMotion: false,
  };
}

function copyState(state: SceneState): SceneState {
  return {
    ...state,
    agents: [...state.agents],
    runtimes: [...state.runtimes],
    ghosts: [...state.ghosts],
    hauntings: [...state.hauntings],
    exorcised: [...state.exorcised],
  };
}

function animationScheduler(document: Document): AnimationScheduler {
  const view = document.defaultView;
  if (view === null) {
    throw new Error('Still Kiroween needs a window to animate the scene.');
  }
  return view;
}

const MAX_BACKING_SCALE = 4;

function resizeCanvas(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): void {
  const devicePixelRatio = backingScale(canvas);
  const width = Math.round(SCENE_WIDTH * devicePixelRatio);
  const height = Math.round(SCENE_HEIGHT * devicePixelRatio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}

/**
 * Backing-store pixels per logical scene pixel. The web demo keeps its
 * explicitly integer-scaled 960px presentation on the 480px logical backing
 * store to keep the dither readback cheap; extension webviews retain DPR.
 */
export function backingScale(
  canvas: Pick<HTMLCanvasElement, 'ownerDocument' | 'clientWidth'> & Partial<Pick<HTMLCanvasElement, 'closest'>>,
): number {
  const webDemo = typeof canvas.closest === 'function'
    && canvas.closest('[data-panel-mode="web"]') !== null;
  if (webDemo) return 1;
  const scale = canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1;
  const devicePixelRatio = Number.isFinite(scale) && scale > 0 ? scale : 1;
  return Math.min(devicePixelRatio, MAX_BACKING_SCALE);
}

function elapsedSinceStart(timestampMs: number, startedAtMs: number | null): number {
  return startedAtMs === null ? 0 : Math.max(0, timestampMs - startedAtMs);
}

function frameDelta(timestampMs: number, previousFrameMs: number | null): number {
  if (previousFrameMs === null) {
    return 0;
  }
  return Math.min(MAX_FRAME_DELTA_MS, Math.max(0, timestampMs - previousFrameMs));
}

function activeExorcisms(starts: readonly ExorcismStart[], elapsedMs: number): ExorcismFx[] {
  return starts.map(({ ghostId, startedAtMs }) => exorcismAt(ghostId, elapsedMs - startedAtMs));
}

function updateExorcisms(
  active: readonly ExorcismStart[],
  exorcised: readonly string[],
  elapsedMs: number,
): ExorcismStart[] {
  const known = new Set(active.map((effect) => effect.ghostId));
  const additions = exorcised
    .filter((ghostId) => !known.has(ghostId))
    .map((ghostId) => ({ ghostId, startedAtMs: elapsedMs }));
  return [...active, ...additions];
}

/**
 * Exorcised ghosts leave the state at once, so their sparkle origin comes from
 * where the prop hung in the previous state.
 */
function newBursts(previous: SceneState, next: SceneState, startedAtMs: number): Burst[] {
  const known = new Set(previous.exorcised);
  const props = new Map(renderLayout(previous).props.map((prop) => [prop.ghostId, prop]));
  return next.exorcised.flatMap((ghostId): Burst[] => {
    const prop = props.get(ghostId);
    if (known.has(ghostId) || prop === undefined) return [];
    return [{ ghostId, origin: { x: prop.anchor.x, y: prop.anchor.y - 14 }, startedAtMs }];
  });
}

function renderLayout(state: SceneState): SceneLayout {
  return computeLayout(state.agents, state.ghosts);
}

function isUsableBounds(bounds: CanvasBounds): boolean {
  return (
    Number.isFinite(bounds.left) &&
    Number.isFinite(bounds.top) &&
    Number.isFinite(bounds.width) &&
    Number.isFinite(bounds.height) &&
    bounds.width > 0 &&
    bounds.height > 0
  );
}

function isFinitePoint(point: ClientPoint): boolean {
  return Number.isFinite(point.clientX) && Number.isFinite(point.clientY);
}
