import { vi } from 'vitest';
import { demoStates } from '../../src/scene/demo-state';
import { displayModel } from '../../src/scene/displayModel';
import { renderFrame } from '../../src/scene/render';
import { agentAccent, mascotFamily, pebbleVariant } from '../../src/scene/skins/clay-image/mascots';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

function context(): CanvasRenderingContext2D {
  const target = {
    fillStyle: '', strokeStyle: '', globalAlpha: 1, lineWidth: 1,
    font: '', textAlign: 'start', textBaseline: 'alphabetic', filter: 'none',
    save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), closePath: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), bezierCurveTo: vi.fn(), arcTo: vi.fn(), arc: vi.fn(),
    rect: vi.fn(), clip: vi.fn(), fill: vi.fn(), stroke: vi.fn(),
    fillRect: vi.fn(), strokeRect: vi.fn(), fillText: vi.fn(), setLineDash: vi.fn(),
    translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(),
  };
  return target as unknown as CanvasRenderingContext2D;
}

describe('scene model presentation', () => {
  it('shows only the final model token while retaining the original run data', () => {
    expect(displayModel('GPT-5.6 Sol')).toBe('Sol');
    expect(displayModel('  Claude   Opus  ')).toBe('Opus');
    expect(displayModel('')).toBe('Unknown');
    expect(demoStates[1]!.runtimes[1]!.run?.model).toBe('GPT-5.6 Sol');
  });

  it('shortens the badge before deterministic glitch corruption', () => {
    const drawBadge = vi.fn();
    const skin = { ...placeholderSkin, id: 'model-presentation', drawBadge };
    renderFrame(context(), { state: demoStates[3]!, elapsedMs: 500, phase: 2 }, skin);
    const labels = drawBadge.mock.calls.map(([, label]) => String(label));

    expect(labels).not.toHaveLength(0);
    expect(labels.every((label) => !label.includes('GPT'))).toBe(true);
    expect(labels.every((label) => Array.from(label).length === 3)).toBe(true);
  });

  it('keeps mascot selection on the original model and gives peer agents distinct accents', () => {
    const looks = [0, 1, 2].map((index) => ({
      agentId: `agent-${index}`, displayName: `Agent ${index}`, model: 'GPT-5.6 Sol', index,
    }));

    expect(looks.map(mascotFamily)).toEqual(['pebble', 'pebble', 'pebble']);
    expect(looks.map((look) => pebbleVariant(look.model))).toEqual(['sun', 'sun', 'sun']);
    expect(new Set(looks.map((look) => agentAccent(look.index))).size).toBe(3);
    expect(agentAccent(1)).toBe(agentAccent(1));
  });
});
