import type { AgentLook, AgentPose, SkinContext } from '../../src/contracts';
import { drawAgent, modelStyle } from '../../src/scene/skins/clay/agent';
import { createFakeContext, type CanvasCall, type FakeCanvas } from './fake-context';

const BOX_X = 30;
const BOX_Y = 80;
const POSES: readonly AgentPose[] = ['seated', 'working', 'celebrate', 'blocked', 'waiting'];

function look(index: number, model: string | null = null): AgentLook {
  return { agentId: `agent-${index}`, displayName: `Agent ${index}`, model, index };
}

function skinContext(fake: FakeCanvas, reducedMotion = false): SkinContext {
  return { ctx: fake.ctx, t: 1200, reducedMotion };
}

function callsNamed(calls: readonly CanvasCall[], name: string): readonly CanvasCall[] {
  return calls.filter((call) => call.name === name);
}

function hasArc(calls: readonly CanvasCall[], x: number, y: number, radius: number): boolean {
  return callsNamed(calls, 'arc').some((call) => call.args[0] === x && call.args[1] === y && call.args[2] === radius);
}

function hasRoundRect(calls: readonly CanvasCall[], x: number, y: number, width: number, height: number): boolean {
  return callsNamed(calls, 'roundRect').some((call) => (
    call.args[0] === x && call.args[1] === y && call.args[2] === width && call.args[3] === height
  ));
}

function colorStops(calls: readonly CanvasCall[]): readonly string[] {
  return callsNamed(calls, 'gradient.addColorStop').map((call) => String(call.args[2]));
}

function draw(index: number, model: string | null, pose: AgentPose = 'seated', frame = 0.25, reducedMotion = false): FakeCanvas {
  const fake = createFakeContext();
  drawAgent(skinContext(fake, reducedMotion), look(index, model), BOX_X, BOX_Y, pose, frame);
  return fake;
}

function drawRole(agentId: string, index: number, model: string): FakeCanvas {
  const fake = createFakeContext();
  const roleLook: AgentLook = { agentId, displayName: agentId, model, index };
  drawAgent(skinContext(fake), roleLook, BOX_X, BOX_Y, 'seated', 0);
  return fake;
}

function expectPointInBox(x: unknown, y: unknown): void {
  expect(Number(x)).toBeGreaterThanOrEqual(0);
  expect(Number(x)).toBeLessThanOrEqual(60);
  expect(Number(y)).toBeGreaterThanOrEqual(0);
  expect(Number(y)).toBeLessThanOrEqual(80);
}

function numericArg(call: CanvasCall, index: number): number {
  return Number(call.args[index]);
}

function expectGeometryInBox(call: CanvasCall): void {
  if (call.name === 'arc') {
    const x = numericArg(call, 0);
    const y = numericArg(call, 1);
    const radius = numericArg(call, 2);
    expectPointInBox(x - radius, y - radius);
    expectPointInBox(x + radius, y + radius);
  } else if (call.name === 'ellipse') {
    const x = numericArg(call, 0);
    const y = numericArg(call, 1);
    const radiusX = numericArg(call, 2);
    const radiusY = numericArg(call, 3);
    expectPointInBox(x - radiusX, y - radiusY);
    expectPointInBox(x + radiusX, y + radiusY);
  } else if (call.name === 'roundRect') {
    const x = numericArg(call, 0);
    const y = numericArg(call, 1);
    const width = numericArg(call, 2);
    const height = numericArg(call, 3);
    expectPointInBox(x, y);
    expectPointInBox(x + width, y + height);
  } else if (call.name === 'moveTo') {
    expectPointInBox(call.args[0], call.args[1]);
  } else if (call.name === 'bezierCurveTo') {
    for (let index = 0; index < 6; index += 2) expectPointInBox(call.args[index], call.args[index + 1]);
  }
}

describe('clay agent model styling', () => {
  it('maps the named model families to their fixed scarf and ornament families', () => {
    expect(modelStyle('GPT-5.6 Sol')).toEqual({ family: 'sol', scarf: { light: '#ffb45e', dark: '#c86b2e' } });
    expect(modelStyle('Terra Build')).toEqual({ family: 'terra', scarf: { light: '#a8b76d', dark: '#65763b' } });
    expect(modelStyle('Luna Pro')).toEqual({ family: 'luna', scarf: { light: '#bfe2ff', dark: '#6f9fc9' } });
    expect(modelStyle(null)).toEqual({ family: 'none', scarf: null });
  });

  it('selects other-model scarf colors deterministically from the first word', () => {
    expect(modelStyle('Claude Sonnet')).toEqual(modelStyle('Claude Opus'));
    expect(modelStyle('Claude Sonnet')).toEqual(modelStyle('claude another'));
    expect(modelStyle('Qwen3 Coder')).not.toEqual(modelStyle('Claude Sonnet'));
  });

  it('draws distinct ornaments for Sol, Terra, Luna, and other models', () => {
    const sol = draw(0, 'GPT-5.6 Sol', 'seated', 0);
    const terra = draw(0, 'Terra Build', 'seated', 0);
    const luna = draw(0, 'Luna Pro', 'seated', 0);
    const other = draw(0, 'Claude Sonnet', 'seated', 0);

    expect(sol.calls).not.toEqual(terra.calls);
    expect(terra.calls).not.toEqual(luna.calls);
    expect(luna.calls).not.toEqual(other.calls);
    expect(hasArc(sol.calls, 22, 12, 4.5)).toBe(true);
    expect(hasArc(luna.calls, 22, 12, 4.5)).toBe(true);
    expect(hasArc(other.calls, 22, 12, 2.8)).toBe(true);
  });
});

describe('clay agent hats and poses', () => {
  it('cycles four recognizable hats by agent order', () => {
    const santa = draw(0, null, 'seated', 0);
    const elf = draw(1, null, 'seated', 0);
    const earmuffs = draw(2, null, 'seated', 0);
    const beanie = draw(3, null, 'seated', 0);

    expect(hasArc(santa.calls, 44, 7, 4)).toBe(true);
    expect(hasArc(elf.calls, 45, 8, 3.5)).toBe(true);
    expect(hasArc(earmuffs.calls, 14, 20, 5)).toBe(true);
    expect(hasArc(earmuffs.calls, 46, 20, 5)).toBe(true);
    expect(hasArc(beanie.calls, 30, 6, 4)).toBe(true);
  });

  it('uses model-family hat silhouettes and colors to separate Luna from other models', () => {
    const luna = draw(3, 'Luna Pro', 'seated', 0);
    const claude = draw(2, 'Claude Opus', 'seated', 0);

    expect(colorStops(luna.calls)).toEqual(expect.arrayContaining(['#f4f5ff', '#9ca6bd']));
    expect(colorStops(claude.calls)).toEqual(expect.arrayContaining(['#ff9a8f', '#c95550']));
    expect(hasArc(luna.calls, 14, 20, 5)).toBe(true);
    expect(hasArc(claude.calls, 30, 6, 4)).toBe(true);
  });

  it('gives each agent role a distinct handheld tool', () => {
    const scanner = drawRole('scanner', 0, 'GPT-5.6 Sol');
    const scene = drawRole('scene', 1, 'Terra');
    const panel = drawRole('panel', 2, 'Luna');
    const extension = drawRole('extension', 3, 'Claude Opus');
    const tools = [scanner, scene, panel, extension].map((fake) => JSON.stringify(fake.calls));

    expect(new Set(tools).size).toBe(4);
    expect(hasArc(scanner.calls, 11, 49, 6.5)).toBe(true);
    expect(hasRoundRect(scene.calls, 8, 49, 5, 15)).toBe(true);
    expect(hasRoundRect(panel.calls, 5, 42, 16, 19)).toBe(true);
    expect(hasRoundRect(extension.calls, 5, 44, 14, 14)).toBe(true);
  });

  it('makes working lean, blocked slump, and waiting raise one arm above the head', () => {
    const working = draw(0, 'GPT-5.6 Sol', 'working', 0.25);
    const blocked = draw(0, 'GPT-5.6 Sol', 'blocked', 0.25);
    const waiting = draw(0, 'GPT-5.6 Sol', 'waiting', 0.25);

    expect(hasArc(working.calls, 37, 30, 13)).toBe(true);
    expect(hasRoundRect(working.calls, 3, 63, 11, 12)).toBe(true);
    expect(hasRoundRect(working.calls, 46, 66, 11, 12)).toBe(true);
    expect(hasArc(blocked.calls, 28, 41.5, 13)).toBe(true);
    expect(hasRoundRect(waiting.calls, 44, 12, 8, 40)).toBe(true);
    expect(callsNamed(working.calls, 'rotate').some((call) => call.args[0] === 0.14)).toBe(true);
    expect(callsNamed(working.calls, 'translate').some((call) => call.args[0] === 37 && call.args[1] === 69)).toBe(true);
    expect(callsNamed(blocked.calls, 'rotate').some((call) => call.args[0] === -0.07)).toBe(true);
  });

  it('renders all five animated poses with distinct deterministic geometry', () => {
    const recordings = POSES.map((pose) => draw(0, 'GPT-5.6 Sol', pose, 0.25).calls);
    const repeated = POSES.map((pose) => draw(0, 'GPT-5.6 Sol', pose, 0.25).calls);

    expect(recordings).toEqual(repeated);
    expect(new Set(recordings.map((calls) => JSON.stringify(calls))).size).toBe(POSES.length);
    expect(hasArc(recordings[2] ?? [], 4, 16.5, 2.5)).toBe(true);
    expect(hasArc(recordings[2] ?? [], 56, 16.5, 2.5)).toBe(true);
  });

  it('freezes pose animation when reduced motion is requested', () => {
    const early = draw(0, 'GPT-5.6 Sol', 'working', 0.15, true);
    const late = draw(0, 'GPT-5.6 Sol', 'working', 0.85, true);

    expect(early.calls).toEqual(late.calls);
  });
});

describe('clay agent bounds and depth', () => {
  it('keeps every pose, hat, and model treatment inside a 60 by 80 logical-pixel box', () => {
    const models = ['GPT-5.6 Sol', 'Terra Build', 'Luna Pro', 'Claude Sonnet'] as const;
    for (const [index, model] of models.entries()) {
      for (const pose of POSES) {
        const fake = draw(index, model, pose, 0.25);
        fake.calls.forEach(expectGeometryInBox);
      }
    }
  });

  it('uses grounded shadows and shared radial clay lighting', () => {
    const fake = draw(0, 'GPT-5.6 Sol', 'working');

    expect(callsNamed(fake.calls, 'ellipse')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'set:filter')).toHaveLength(1);
    expect(callsNamed(fake.calls, 'createRadialGradient').length).toBeGreaterThan(20);
    expect(callsNamed(fake.calls, 'stroke').length).toBeGreaterThan(20);
  });

  it('ignores non-finite anchors', () => {
    const fake = createFakeContext();

    drawAgent(skinContext(fake), look(0), Number.NaN, BOX_Y, 'seated', 0);

    expect(fake.calls).toEqual([]);
  });
});
