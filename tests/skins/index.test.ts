import { performance } from 'node:perf_hooks';
import type { AgentLook, PropKind, SkinContext } from '../../src/contracts';
import { clay } from '../../src/scene/skins/clay';
import { createFakeContext, type FakeCanvas } from './fake-context';

const WIDTH = 480;
const HEIGHT = 300;
const FRAME_COUNT = 200;
const MAX_FRAME_TIME_MS = 6;
const LOOKS: readonly AgentLook[] = [
  { agentId: 'scanner', displayName: 'Scanner', model: 'GPT-5.6 Sol', index: 0 },
  { agentId: 'scene', displayName: 'Scene', model: 'Terra Build', index: 1 },
  { agentId: 'panel', displayName: 'Panel', model: 'Luna Pro', index: 2 },
  { agentId: 'extension', displayName: 'Extension', model: 'Claude Sonnet', index: 3 },
];
const PROP_KINDS: readonly PropKind[] = ['scroll', 'board', 'clock'];

function skinContext(fake: FakeCanvas, t = 2400, reducedMotion = false): SkinContext {
  return { ctx: fake.ctx, t, reducedMotion };
}

function drawFullFrame(t = 2400, reducedMotion = false, recordCalls = true): FakeCanvas {
  const fake = createFakeContext({ recordCalls });
  const context = skinContext(fake, t, reducedMotion);

  fake.ctx.setTransform(2, 0, 0, 2, 0, 0);
  clay.drawBackground(context, WIDTH, HEIGHT);
  clay.drawDesk(context, 242, 226);
  LOOKS.forEach((look, index) => {
    clay.drawAgent(context, look, 178 + index * 62, 278, 'working', 0.35);
    clay.drawBadge(context, look.model ?? look.displayName, 178 + index * 62, 183, index / 4);
  });
  PROP_KINDS.forEach((kind, index) => {
    clay.drawProp(context, kind, 142 + index * 44, 126, 'suspicious', 0.25);
  });
  clay.drawSilhouette(context, 112, 214, 0.85);
  clay.drawMiniGhost(context, 360, 190);
  return fake;
}

function measureAverageFrameTime(): number {
  for (let index = 0; index < 5; index += 1) drawFullFrame(index * 16, false, false);
  const startedAt = performance.now();
  for (let index = 0; index < FRAME_COUNT; index += 1) drawFullFrame(index * 16, false, false);
  return (performance.now() - startedAt) / FRAME_COUNT;
}

describe('clay skin assembly', () => {
  it('implements the complete Skin contract with the approved horror palette', () => {
    expect(clay.id).toBe('clay');
    expect(clay.horror).toEqual({
      levels: ['#0a0706', '#2b1312', '#4b4429', '#cbb89a'],
      accent: '#b0101a',
    });
    expect(Object.keys(clay).sort()).toEqual([
      'drawAgent',
      'drawBackground',
      'drawBadge',
      'drawDesk',
      'drawMiniGhost',
      'drawProp',
      'drawSilhouette',
      'horror',
      'id',
      'measureBadge',
    ]);
  });

  it('renders an entire frame deterministically through the assembled skin', () => {
    const first = drawFullFrame();
    const second = drawFullFrame();

    expect(first.calls.length).toBeGreaterThan(1_000);
    expect(first.calls).toEqual(second.calls);
  });

  it('removes time-based movement when reduced motion is requested', () => {
    expect(drawFullFrame(0, true).calls).toEqual(drawFullFrame(9000, true).calls);
  });

  it('renders a full room frame within the six millisecond budget', () => {
    expect(measureAverageFrameTime()).toBeLessThanOrEqual(MAX_FRAME_TIME_MS);
  });
});
