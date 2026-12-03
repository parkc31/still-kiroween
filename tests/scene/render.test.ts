import { vi } from 'vitest';
import { demoStates } from '../../src/scene/demo-state';
import { renderFrame } from '../../src/scene/render';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

interface FakeContext {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  globalAlpha: number;
  lineWidth: number;
  lineWidths: number[];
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
    lineWidths: [],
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
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
  };

  let lineWidth = 1;
  Object.defineProperty(calls, 'lineWidth', {
    get: () => lineWidth,
    set: (value: number) => {
      lineWidth = value;
      calls.lineWidths.push(value);
    },
  });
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

  it('returns identical moving actor frames for identical explicit time inputs', () => {
    const first = createContext();
    const second = createContext();
    const options = { state: demoStates[0]!, elapsedMs: 4_500, phase: 18, deltaMs: 4_500 };
    const firstResult = renderFrame(first.context, options, placeholderSkin);
    const secondResult = renderFrame(second.context, options, placeholderSkin);
    expect(firstResult.actors).toEqual(secondResult.actors);
    expect(firstResult.layout.agents).toEqual(secondResult.layout.agents);
  });

  it('renders distinct text glyphs for working, possessed, and unaffected status', () => {
    const healthy = createContext();
    renderFrame(healthy.context, { state: demoStates[0]!, elapsedMs: 500, phase: 2 }, placeholderSkin);
    const haunted = createContext();
    renderFrame(haunted.context, { state: demoStates[2]!, elapsedMs: 500, phase: 2 }, placeholderSkin);
    const glyphs = [...healthy.calls.fillText.mock.calls, ...haunted.calls.fillText.mock.calls].map(([text]) => text);
    expect(glyphs).toEqual(expect.arrayContaining(['W', '!', '✓']));
    expect(glyphs.every((text) => !String(text).includes('GPT'))).toBe(true);
  });

  it('draws a quiet possession dot instead of a red alert before rot spreads', () => {
    const { context, calls } = createContext();
    const base = demoStates[2]!;
    const cute = {
      ...base,
      hauntings: base.hauntings.map((haunting) => ({ ...haunting, stage: 'cute' as const, spread: 0 })),
    };
    renderFrame(context, { state: cute, elapsedMs: 500, phase: 2 }, placeholderSkin);
    const glyphs = calls.fillText.mock.calls.map(([text]) => text);

    expect(glyphs).toContain('•');
    expect(glyphs).not.toContain('!');
  });

  it('draws a thin curved possession thread from a scary prop to its agent head', () => {
    const { context, calls } = createContext();
    renderFrame(context, {
      state: { ...demoStates[2]!, selectedGhostId: null },
      elapsedMs: 500,
      phase: 2,
    }, placeholderSkin);

    expect(calls.setLineDash).toHaveBeenCalledWith([1, 3.5]);
    expect(calls.lineWidths).toContain(0.55);
    expect(calls.bezierCurveTo).toHaveBeenCalled();
    expect(calls.stroke).toHaveBeenCalled();
  });

  it('protects unaffected agents before final collapse and haunts possessed agents', () => {
    const { context, calls } = createContext();
    const drawHauntedAgent = vi.fn();
    const state = {
      ...demoStates[2]!,
      hauntings: demoStates[2]!.hauntings.map((haunting) => ({ ...haunting, spread: 0.8, final: false })),
    };
    const hauntedSkin = { ...placeholderSkin, id: 'haunted-layer-test', drawHauntedAgent };
    const result = renderFrame(context, { state, elapsedMs: 500, phase: 2 }, hauntedSkin);
    const cellAtCenter = (agentIndex: number) => {
      const area = result.layout.agents[agentIndex]!.protectedArea;
      const column = Math.floor((area.x + area.width / 2) / result.field.cellSize);
      const row = Math.floor((area.y + area.height / 2) / result.field.cellSize);
      return result.field.cells[row * result.field.columns + column];
    };

    expect(cellAtCenter(0)).toBe(0);
    expect(cellAtCenter(1)).not.toBe(0);
    expect(drawHauntedAgent).toHaveBeenCalled();
    expect(calls.rect).toHaveBeenCalled();
    expect(calls.clip).toHaveBeenCalled();
  });

  it('keeps clean room cells visible until final collapse and ignores wandering spread', () => {
    const base = demoStates[2]!;
    const midState = {
      ...base,
      hauntings: base.hauntings.map((haunting) => ({ ...haunting, spread: 0.75, final: false })),
    };
    const finalState = {
      ...base,
      hauntings: base.hauntings.map((haunting) => ({ ...haunting, spread: 1, final: true })),
    };
    const wanderingState = {
      ...midState,
      ghosts: midState.ghosts.map((ghost) => ({ ...ghost, kind: 'wandering' as const, possesses: [] })),
    };
    const mid = renderFrame(createContext().context, { state: midState, elapsedMs: 500, phase: 2 }, placeholderSkin);
    const final = renderFrame(createContext().context, { state: finalState, elapsedMs: 500, phase: 2 }, placeholderSkin);
    const wandering = renderFrame(createContext().context, { state: wanderingState, elapsedMs: 500, phase: 2 }, placeholderSkin);

    expect(mid.field.ratio).toBeGreaterThan(0);
    expect(mid.field.ratio).toBeLessThan(1);
    expect(final.field.ratio).toBeGreaterThan(mid.field.ratio);
    expect(wandering.field.ratio).toBe(0);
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

  it('draws possessed eyes after contaminated cells and never adds them to healthy agents', () => {
    const intact = createContext();
    const drawPossessedEyes = vi.fn();
    const eyeSkin = { ...placeholderSkin, id: 'possessed-eyes-test', drawPossessedEyes };
    renderFrame(intact.context, { state: demoStates[0]!, elapsedMs: 500, phase: 2 }, eyeSkin);
    expect(drawPossessedEyes).not.toHaveBeenCalled();

    const final = createContext();
    renderFrame(final.context, { state: demoStates[3]!, elapsedMs: 500, phase: 2 }, eyeSkin);
    expect(drawPossessedEyes).toHaveBeenCalledTimes(1);
    expect(drawPossessedEyes.mock.calls[0]?.[1].agentId).toBe('scene-dev');
    expect(drawPossessedEyes.mock.calls[0]?.[6]).toEqual({ level: 'scary', alpha: 1, glowRadius: 1.5 });

    const cellOrders = final.calls.fillRect.mock.calls.flatMap((args, index) => (
      args[2] === 4 && args[3] === 4 ? [final.calls.fillRect.mock.invocationCallOrder[index]!] : []
    ));
    expect(cellOrders.length).toBeGreaterThan(0);
    expect(drawPossessedEyes.mock.invocationCallOrder[0]).toBeGreaterThan(Math.max(...cellOrders));
  });
});
