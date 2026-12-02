import {
  SCENE_HEIGHT,
  SCENE_WIDTH,
  type SceneHandle,
  type SceneState,
  type Skin,
} from '../contracts';
import { exorcismAt, type ExorcismFx } from './exorcismFx';
import { computeLayout, type Rect, type SceneLayout } from './layout';
import { renderFrame, type RenderFrameResult } from './render';
import { placeholderSkin } from './skins/placeholder';

const FRAME_PHASE_MS = 250;
const MAX_FRAME_DELTA_MS = 100;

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
  let actors: RenderFrameResult['actors'] = [];
  let exorcisms: readonly ExorcismStart[] = [];
  let stats = { hauntedRatio: 0 };
  let startedAtMs: number | null = null;
  let previousFrameMs: number | null = null;
  let frameHandle: number | null = null;
  let destroyed = false;
  let ghostClick: ((ghostId: string) => void) | null = null;
  let agentClick: ((agentId: string) => void) | null = null;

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
    }, skin);
    actors = result.actors;
    stats = { hauntedRatio: result.hauntedRatio };
    previousFrameMs = timestampMs;
  }

  function scheduleFrame(): void {
    if (destroyed || document.hidden || frameHandle !== null) {
      return;
    }
    frameHandle = scheduler.requestAnimationFrame((timestampMs) => {
      frameHandle = null;
      render(timestampMs);
      scheduleFrame();
    });
  }

  function handleVisibilityChange(): void {
    if (document.hidden) {
      cancelFrame();
      previousFrameMs = null;
      return;
    }
    scheduleFrame();
  }

  function handleClick(event: MouseEvent): void {
    const point = clientPointToScenePoint(event, canvas.getBoundingClientRect());
    if (point === null) {
      return;
    }
    const layout = renderLayout(state);
    const ghost = layout.props.find((prop) => pointInBounds(point, prop.bounds));
    if (ghost !== undefined) {
      ghostClick?.(ghost.ghostId);
      return;
    }
    const agent = layout.agents.find((placement) => pointInBounds(point, placement.clickArea));
    if (agent !== undefined) {
      agentClick?.(agent.agentId);
    }
  }

  function cancelFrame(): void {
    if (frameHandle !== null) {
      scheduler.cancelAnimationFrame(frameHandle);
      frameHandle = null;
    }
  }

  canvas.addEventListener('click', handleClick);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  render(0);
  scheduleFrame();

  return {
    update(nextState): void {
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
  if (canvas.style.width === '') {
    canvas.style.width = `${SCENE_WIDTH}px`;
  }
  if (canvas.style.height === '') {
    canvas.style.height = `${SCENE_HEIGHT}px`;
  }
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
 * Backing-store pixels per logical scene pixel: device pixel ratio times how much
 * CSS has stretched the canvas beyond its 480px logical width, so a scene shown
 * larger than 480px stays sharp instead of being upscaled.
 */
export function backingScale(canvas: Pick<HTMLCanvasElement, 'ownerDocument' | 'clientWidth'>): number {
  const scale = canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1;
  const devicePixelRatio = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const shown = canvas.clientWidth;
  const stretch = Number.isFinite(shown) && shown > SCENE_WIDTH ? shown / SCENE_WIDTH : 1;
  return Math.min(devicePixelRatio * stretch, MAX_BACKING_SCALE);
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

function renderLayout(state: SceneState): SceneLayout {
  return computeLayout(state.agents, state.ghosts);
}

function pointInBounds(point: ScenePoint, bounds: Rect): boolean {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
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
