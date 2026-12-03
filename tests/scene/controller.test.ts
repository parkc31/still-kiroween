import { describe, expect, it, vi } from 'vitest';
import { selectedGhostBubble } from '../../src/scene/annotations';
import { demoStates } from '../../src/scene/demo-state';
import { clientPointToScenePoint, createScene } from '../../src/scene/index';
import { computeLayout } from '../../src/scene/layout';

interface FakeContext {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  globalAlpha: number;
  lineWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  beginPath: ReturnType<typeof vi.fn>;
  rect: ReturnType<typeof vi.fn>;
  clip: ReturnType<typeof vi.fn>;
  moveTo: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
  bezierCurveTo: ReturnType<typeof vi.fn>;
  fill: ReturnType<typeof vi.fn>;
  stroke: ReturnType<typeof vi.fn>;
  fillRect: ReturnType<typeof vi.fn>;
  strokeRect: ReturnType<typeof vi.fn>;
  setLineDash: ReturnType<typeof vi.fn>;
  save: ReturnType<typeof vi.fn>;
  restore: ReturnType<typeof vi.fn>;
  translate: ReturnType<typeof vi.fn>;
  rotate: ReturnType<typeof vi.fn>;
  scale: ReturnType<typeof vi.fn>;
  arcTo: ReturnType<typeof vi.fn>;
  arc: ReturnType<typeof vi.fn>;
  fillText: ReturnType<typeof vi.fn>;
  clearRect: ReturnType<typeof vi.fn>;
  setTransform: ReturnType<typeof vi.fn>;
}

interface FakeCanvas extends HTMLCanvasElement {
  emit(type: string, event: Event): void;
}

interface FakeDocument extends Document {
  setHidden(hidden: boolean): void;
  emit(type: string): void;
}

function createContext(): FakeContext {
  return {
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    setLineDash: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    arcTo: vi.fn(),
    arc: vi.fn(),
    fillText: vi.fn(),
    clearRect: vi.fn(),
    setTransform: vi.fn(),
  };
}

function createDocument(): {
  document: FakeDocument;
  requestAnimationFrame: ReturnType<typeof vi.fn>;
  cancelAnimationFrame: ReturnType<typeof vi.fn>;
} {
  let hidden = false;
  const listeners = new Map<string, EventListener>();
  const requestAnimationFrame = vi.fn(() => 11);
  const cancelAnimationFrame = vi.fn();
  const view = {
    devicePixelRatio: 2,
    requestAnimationFrame,
    cancelAnimationFrame,
  } as unknown as Window;
  const document = {
    get hidden() {
      return hidden;
    },
    defaultView: view,
    addEventListener(type: string, listener: EventListener) {
      listeners.set(type, listener);
    },
    removeEventListener(type: string) {
      listeners.delete(type);
    },
    setHidden(nextHidden: boolean) {
      hidden = nextHidden;
    },
    emit(type: string) {
      listeners.get(type)?.(new Event(type));
    },
  } as unknown as FakeDocument;

  return { document, requestAnimationFrame, cancelAnimationFrame };
}

function createCanvas(document: FakeDocument, context: FakeContext): FakeCanvas {
  const listeners = new Map<string, EventListener>();
  return {
    width: 0,
    height: 0,
    style: { width: '', height: '' },
    ownerDocument: document,
    getContext: vi.fn(() => context),
    getBoundingClientRect: vi.fn(() => ({ left: 10, top: 20, width: 960, height: 600 })),
    addEventListener(type: string, listener: EventListener) {
      listeners.set(type, listener);
    },
    removeEventListener(type: string) {
      listeners.delete(type);
    },
    emit(type: string, event: Event) {
      listeners.get(type)?.(event);
    },
  } as unknown as FakeCanvas;
}

describe('clientPointToScenePoint', () => {
  it('maps displayed canvas coordinates to the fixed scene coordinates', () => {
    expect(clientPointToScenePoint(
      { clientX: 490, clientY: 320 },
      { left: 10, top: 20, width: 960, height: 600 },
    )).toEqual({ x: 240, y: 150 });
  });

  it('rejects points when the displayed canvas has invalid dimensions', () => {
    expect(clientPointToScenePoint(
      { clientX: 10, clientY: 20 },
      { left: 10, top: 20, width: 0, height: 600 },
    )).toBeNull();
  });
});

describe('createScene', () => {
  it('scales for device pixels, dispatches hits, and pauses while hidden', () => {
    const { document, requestAnimationFrame, cancelAnimationFrame } = createDocument();
    const context = createContext();
    const canvas = createCanvas(document, context);
    const scene = createScene(canvas);
    const ghostClick = vi.fn();
    const agentClick = vi.fn();
    scene.onGhostClick(ghostClick);
    scene.onAgentClick(agentClick);
    scene.update(demoStates[2]!);

    canvas.emit('click', { clientX: 90, clientY: 104 } as MouseEvent);
    canvas.emit('click', { clientX: 212, clientY: 520 } as MouseEvent);

    expect(canvas.width).toBe(960);
    expect(canvas.height).toBe(600);
    expect(canvas.style.width).toBe('');
    expect(canvas.style.height).toBe('');
    expect(context.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(ghostClick).toHaveBeenCalledWith('demo-dead-path');
    expect(agentClick).toHaveBeenCalledWith('kiro');
    expect(scene.getStats().hauntedRatio).toBeGreaterThan(0);

    document.setHidden(true);
    document.emit('visibilitychange');
    expect(cancelAnimationFrame).toHaveBeenCalledWith(11);

    document.setHidden(false);
    document.emit('visibilitychange');
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2);

    scene.destroy();
    expect(cancelAnimationFrame).toHaveBeenCalledTimes(2);
  });

  it('dispatches a selected evidence-bubble click through the ghost callback', () => {
    const { document } = createDocument();
    const canvas = createCanvas(document, createContext());
    const scene = createScene(canvas);
    const ghostClick = vi.fn();
    const state = demoStates[2]!;
    const bubble = selectedGhostBubble(computeLayout(state.agents, state.ghosts), state)!;
    scene.onGhostClick(ghostClick);
    scene.update(state);
    canvas.emit('click', {
      clientX: 10 + (bubble.bounds.x + bubble.bounds.width / 2) * 2,
      clientY: 20 + (bubble.bounds.y + bubble.bounds.height / 2) * 2,
    } as MouseEvent);
    expect(ghostClick).toHaveBeenCalledWith('demo-dead-path');
    scene.destroy();
  });

  it('shows a pointer cursor over characters and props, and clears it on leave', () => {
    const { document } = createDocument();
    const canvas = createCanvas(document, createContext());
    const scene = createScene(canvas);
    scene.update(demoStates[2]!);

    canvas.emit('pointermove', { clientX: 212, clientY: 520 } as MouseEvent);
    expect((canvas.style as { cursor?: string }).cursor).toBe('pointer');
    canvas.emit('pointermove', { clientX: 490, clientY: 320 } as MouseEvent);
    expect((canvas.style as { cursor?: string }).cursor).toBe('');
    canvas.emit('pointermove', { clientX: 90, clientY: 104 } as MouseEvent);
    expect((canvas.style as { cursor?: string }).cursor).toBe('pointer');
    canvas.emit('pointerleave', {} as MouseEvent);
    expect((canvas.style as { cursor?: string }).cursor).toBe('');
    scene.destroy();
  });

  it('caps animation at 30 frames per second', () => {
    const { document, requestAnimationFrame } = createDocument();
    const context = createContext();
    const scene = createScene(createCanvas(document, context));
    const latestFrame = () => requestAnimationFrame.mock.calls.at(-1)![0] as FrameRequestCallback;
    const renders = () => context.setTransform.mock.calls.length;

    latestFrame()(1_000);
    const afterFirst = renders();
    latestFrame()(1_010);
    expect(renders()).toBe(afterFirst);
    latestFrame()(1_040);
    expect(renders()).toBe(afterFirst + 1);
    scene.destroy();
  });
});
