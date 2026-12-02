import { vi } from 'vitest';
import { demoStates } from '../../src/scene/demo-state';
import { renderFrame } from '../../src/scene/render';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

interface FakeContext {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  globalAlpha: number;
  lineWidth: number;
  beginPath: ReturnType<typeof vi.fn>;
  rect: ReturnType<typeof vi.fn>;
  clip: ReturnType<typeof vi.fn>;
  moveTo: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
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
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
}

function createContext(): { context: CanvasRenderingContext2D; calls: FakeContext } {
  const calls: FakeContext = {
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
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
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
  };

  return { context: calls as unknown as CanvasRenderingContext2D, calls };
}

describe('renderFrame', () => {
  it('renders every development state with the placeholder skin', () => {
    for (const state of demoStates) {
      const { context, calls } = createContext();
      const result = renderFrame(context, {
        state,
        elapsedMs: 500,
        phase: 2,
        deltaMs: 16,
      }, placeholderSkin);

      expect(result.hauntedRatio).toBeGreaterThanOrEqual(0);
      expect(result.hauntedRatio).toBeLessThanOrEqual(1);
      expect(result.actors).toHaveLength(state.runtimes.length);
      expect(calls.fill).toHaveBeenCalled();
      expect(calls.arc).toHaveBeenCalled();
    }
  });

  it('draws a possession thread from a scary prop to its agent head', () => {
    const { context, calls } = createContext();
    renderFrame(context, {
      state: demoStates[2]!,
      elapsedMs: 500,
      phase: 2,
    }, placeholderSkin);

    expect(calls.setLineDash).toHaveBeenCalledWith([2, 3]);
    expect(calls.lineWidth).toBe(1.25);
    expect(calls.stroke).toHaveBeenCalled();
  });

  it('lets haunted cells cross agents and clips the horror mascot layer to those cells', () => {
    const { context, calls } = createContext();
    const drawHauntedAgent = vi.fn();
    const state = {
      ...demoStates[2]!,
      hauntings: demoStates[2]!.hauntings.map((haunting) => ({ ...haunting, spread: 1, final: false })),
    };
    const hauntedSkin = { ...placeholderSkin, id: 'haunted-layer-test', drawHauntedAgent };
    const result = renderFrame(context, { state, elapsedMs: 500, phase: 2 }, hauntedSkin);
    const area = result.layout.agents[0]!.protectedArea;
    const columns = Array.from({ length: Math.ceil(area.width / result.field.cellSize) }, (_, i) => Math.floor(area.x / result.field.cellSize) + i);
    const rows = Array.from({ length: Math.ceil(area.height / result.field.cellSize) }, (_, i) => Math.floor(area.y / result.field.cellSize) + i);
    const cells = rows.flatMap((row) => columns.map((column) => result.field.cells[row * result.field.columns + column]));
    expect(cells.some((cell) => cell !== 0)).toBe(true);
    expect(drawHauntedAgent).toHaveBeenCalled();
    expect(calls.rect).toHaveBeenCalled();
    expect(calls.clip).toHaveBeenCalled();
  });

  it('applies final-stage glitch offsets to the haunted mascot layer too', () => {
    const { context } = createContext();
    const drawHauntedAgent = vi.fn();
    const hauntedSkin = { ...placeholderSkin, id: 'haunted-final-test', drawHauntedAgent };
    renderFrame(context, {
      state: demoStates[3]!,
      elapsedMs: 500,
      phase: 2,
    }, hauntedSkin);
    expect(drawHauntedAgent.mock.calls.length).toBeGreaterThan(demoStates[3]!.agents.length);
  });

  it('draws chromatic offset passes only during the final stage', () => {
    const { context, calls } = createContext();
    renderFrame(context, {
      state: demoStates[3]!,
      elapsedMs: 500,
      phase: 2,
    }, placeholderSkin);

    expect(calls.translate).toHaveBeenCalledWith(2.5, 0);
    expect(calls.translate).toHaveBeenCalledWith(-2.5, 0);
  });
});
