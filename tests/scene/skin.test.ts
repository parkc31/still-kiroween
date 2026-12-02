import { vi } from 'vitest';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

interface FakeContext {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  beginPath: ReturnType<typeof vi.fn>;
  moveTo: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
  arcTo: ReturnType<typeof vi.fn>;
  arc: ReturnType<typeof vi.fn>;
  fill: ReturnType<typeof vi.fn>;
  stroke: ReturnType<typeof vi.fn>;
  fillText: ReturnType<typeof vi.fn>;
}

function createContext(): { context: CanvasRenderingContext2D; calls: FakeContext } {
  const calls: FakeContext = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arcTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
  };

  return { context: calls as unknown as CanvasRenderingContext2D, calls };
}

describe('placeholderSkin', () => {
  it('implements the complete Skin contract with basic canvas primitives', () => {
    const { context, calls } = createContext();
    const skinContext = { ctx: context, t: 0, reducedMotion: false };

    placeholderSkin.drawBackground(skinContext, 480, 300);
    placeholderSkin.drawProp(skinContext, 'scroll', 24, 24, 'cute', 0);
    placeholderSkin.drawProp(skinContext, 'board', 48, 24, 'suspicious', 0.5);
    placeholderSkin.drawProp(skinContext, 'clock', 72, 24, 'scary', 1);
    placeholderSkin.drawDesk(skinContext, 120, 200);
    placeholderSkin.drawAgent(
      skinContext,
      { agentId: 'kiro', displayName: 'Kiro', model: null, index: 0 },
      180,
      200,
      'working',
      0.5,
    );
    placeholderSkin.drawSilhouette(skinContext, 220, 200, 1);
    placeholderSkin.drawBadge(skinContext, 'GPT-5.6 Sol', 180, 140, 0.5);
    placeholderSkin.drawMiniGhost(skinContext, 220, 150);

    expect(placeholderSkin.id).toBe('placeholder');
    expect(placeholderSkin.horror.levels).toHaveLength(4);
    expect(calls.arcTo).toHaveBeenCalled();
    expect(calls.arc).toHaveBeenCalled();
    expect(calls.lineTo).toHaveBeenCalled();
    expect(calls.fillText).toHaveBeenCalledWith('GPT-5.6 Sol', 180, 140);
  });
});
