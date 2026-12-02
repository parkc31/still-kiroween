import { describe, expect, it } from 'vitest';
import type { AgentLook, SkinContext } from '../../src/contracts';
import { clay } from '../../src/scene/skins/clay';
import { createClayImageSkin } from '../../src/scene/skins/clay-image';
import { ASSET_NAMES, createImageLibrary, type AssetName, type ImageLibrary } from '../../src/scene/skins/clay-image/library';
import { pebbleVariant, mascotAsset, mascotFamily } from '../../src/scene/skins/clay-image/mascots';
import { ASSET_URLS } from '../../src/scene/skins/clay-image/urls';
import { createFakeContext, type CanvasCall } from './fake-context';

function look(model: string | null, index = 0): AgentLook {
  return { agentId: 'a', displayName: 'A', model, index };
}

function libraryWith(ready: readonly AssetName[]): ImageLibrary {
  const images = new Map(ready.map((name) => [name, { name } as unknown as CanvasImageSource]));
  return { get: (name) => images.get(name) ?? null };
}

function context(): { c: SkinContext; readonly calls: readonly CanvasCall[] } {
  const fake = createFakeContext();
  return { c: { ctx: fake.ctx, t: 0, reducedMotion: false }, get calls() { return fake.calls; } };
}

const drawImages = (calls: readonly CanvasCall[]) => calls.filter((call) => call.name === 'drawImage');

describe('clay image skin mascots', () => {
  it('chooses the mascot family from the running model name', () => {
    expect(mascotFamily(look('Claude Opus'))).toBe('quill');
    expect(mascotFamily(look('Grok 4'))).toBe('spark');
    expect(['GPT-5.6 Sol', 'Terra', 'Luna'].map((model) => mascotFamily(look(model)))).toEqual(['pebble', 'pebble', 'pebble']);
    expect([0, 1, 2, 3].map((index) => mascotFamily(look(null, index)))).toEqual(['pebble', 'quill', 'spark', 'pebble']);
  });

  it('maps GPT sub-models to their charm and every family to its pose image', () => {
    expect(['GPT-5.6 Sol', 'GPT Terra', 'GPT Luna', null].map(pebbleVariant)).toEqual(['sun', 'leaf', 'moon', 'sun']);
    expect(mascotAsset('spark', 'blocked')).toBe('spark-blocked');
    expect(mascotAsset('spark', 'blocked', true)).toBe('spark-blocked-haunted');
  });

  it('declares a bundled URL for every asset name', () => {
    expect(Object.keys(ASSET_URLS).sort()).toEqual([...ASSET_NAMES].sort());
    expect(ASSET_NAMES).toHaveLength(40);
  });
});

describe('clay image skin drawing', () => {
  it('draws the pose image at the logical 64x96 size with the feet on the baseline', () => {
    const skin = createClayImageSkin(libraryWith(['quill-working']), clay);
    const scene = context();
    skin.drawAgent(scene.c, look('Claude Opus'), 100, 200, 'working', 0);
    const [call] = drawImages(scene.calls);
    expect(drawImages(scene.calls)).toHaveLength(1);
    expect(call?.args.slice(1)).toEqual([68, 108, 64, 96]);
  });

  it('hangs the charm on GPT mascots only', () => {
    const skin = createClayImageSkin(libraryWith(['pebble-seated', 'ornament-moon', 'quill-seated']), clay);
    const pebble = context();
    skin.drawAgent(pebble.c, look('GPT Luna'), 100, 200, 'seated', 0);
    expect(drawImages(pebble.calls)).toHaveLength(2);
    const quill = context();
    skin.drawAgent(quill.c, look('Claude Opus'), 100, 200, 'seated', 0);
    expect(drawImages(quill.calls)).toHaveLength(1);
  });

  it('draws the pixel-aligned horror pose without another shadow', () => {
    const skin = createClayImageSkin(libraryWith(['quill-seated', 'quill-seated-haunted']), clay);
    const scene = context();
    skin.drawHauntedAgent(scene.c, look('Claude Opus'), 100, 200, 'seated', 0);
    expect(drawImages(scene.calls)[0]?.args.slice(1)).toEqual([68, 108, 64, 96]);
    expect(scene.calls.some((call) => call.name === 'ellipse')).toBe(false);
  });

  it('does not substitute a healthy image when the horror layer is missing', () => {
    const skin = createClayImageSkin(libraryWith(['quill-seated']), clay);
    const scene = context();
    skin.drawHauntedAgent(scene.c, look('Claude Opus'), 100, 200, 'seated', 0);
    expect(drawImages(scene.calls)).toHaveLength(0);
  });

  it('does not paint a horror image over the code fallback before its healthy pair loads', () => {
    const skin = createClayImageSkin(libraryWith(['quill-seated-haunted']), clay);
    const scene = context();
    skin.drawHauntedAgent(scene.c, look('Claude Opus'), 100, 200, 'seated', 0);
    expect(drawImages(scene.calls)).toHaveLength(0);
  });

  it('keeps the healthy charm below the clipped Pebble horror layer', () => {
    const skin = createClayImageSkin(libraryWith(['pebble-seated', 'pebble-seated-haunted', 'ornament-moon']), clay);
    const scene = context();
    skin.drawHauntedAgent(scene.c, look('GPT Luna'), 100, 200, 'seated', 0);
    expect(drawImages(scene.calls)).toHaveLength(1);
  });

  it('stands still when reduced motion is requested', () => {
    const skin = createClayImageSkin(libraryWith(['spark-celebrate']), clay);
    const draw = (frame: number) => {
      const fake = createFakeContext();
      skin.drawAgent({ ctx: fake.ctx, t: 0, reducedMotion: true }, look('Grok'), 50, 150, 'celebrate', frame);
      return drawImages(fake.calls)[0]?.args;
    };
    expect(draw(0.25)).toEqual(draw(0.75));
  });

  it('grays rule props by stage and restores them while exorcising', () => {
    const skin = createClayImageSkin(libraryWith(['prop-clock']), clay);
    const scary = context();
    skin.drawProp(scary.c, 'clock', 80, 70, 'scary', 0);
    expect(drawImages(scary.calls)).toHaveLength(1);
    expect(scary.calls.some((call) => call.name === 'set:filter' && String(call.args[0]).includes('grayscale'))).toBe(true);
    const restoring = context();
    skin.drawProp(restoring.c, 'clock', 80, 70, 'scary', 0.5);
    expect(drawImages(restoring.calls)).toHaveLength(2);
  });
});

describe('clay image skin fallback', () => {
  it('stands the desk image on its floor anchor and lights the monitor only while loaded', () => {
    const skin = createClayImageSkin(libraryWith(['desk']), clay);
    const scene = context();
    skin.drawDesk(scene.c, 100, 280);
    const [desk] = drawImages(scene.calls);
    const [, , top, width, height] = desk!.args as number[];
    expect(width).toBe(96);
    expect(top! + height! * (352 / 360)).toBeCloseTo(280, 6);

    skin.drawDeskScreen(scene.c, 100, 280, 0.8);
    expect(scene.calls.some((call) => call.name === 'createRadialGradient')).toBe(true);
    const unloaded = createClayImageSkin(libraryWith([]), clay);
    const empty = context();
    unloaded.drawDeskScreen(empty.c, 100, 280, 0.8);
    expect(empty.calls).toHaveLength(0);
  });

  it('twinkles tree lights and drops window snow, but adds nothing under reduced motion', () => {
    const skin = createClayImageSkin(libraryWith(['bg-room']), clay);
    const moving = context();
    skin.drawBackground(moving.c, 480, 300);
    expect(moving.calls.filter((call) => call.name === 'arc').length).toBeGreaterThan(10);
    const still = createFakeContext();
    skin.drawBackground({ ctx: still.ctx, t: 0, reducedMotion: true }, 480, 300);
    expect(drawImages(still.calls)).toHaveLength(1);
    expect(still.calls.filter((call) => call.name === 'arc')).toHaveLength(0);
  });

  it('uses the code-drawn clay skin for everything while no image is ready', () => {
    const skin = createClayImageSkin(libraryWith([]), clay);
    const scene = context();
    skin.drawBackground(scene.c, 480, 300);
    skin.drawProp(scene.c, 'scroll', 40, 42, 'cute', 0);
    skin.drawDesk(scene.c, 100, 268);
    skin.drawAgent(scene.c, look(null), 100, 250, 'seated', 0);
    skin.drawSilhouette(scene.c, 200, 250, 1);
    skin.drawMiniGhost(scene.c, 60, 200);
    expect(scene.calls.length).toBeGreaterThan(0);
    expect(drawImages(scene.calls)).toHaveLength(0);
  });

  it('never loads images where no Image constructor exists', () => {
    const library = createImageLibrary(ASSET_URLS);
    expect(ASSET_NAMES.every((name) => library.get(name) === null)).toBe(true);
  });

  it('reports an image only after it has decoded', () => {
    const images: { complete: boolean; naturalWidth: number; src: string; decoding: string }[] = [];
    const library = createImageLibrary(ASSET_URLS, () => {
      const image = { complete: false, naturalWidth: 0, src: '', decoding: '' };
      images.push(image);
      return image as unknown as HTMLImageElement;
    });
    expect(library.get('desk')).toBeNull();
    images.forEach((image) => Object.assign(image, { complete: true, naturalWidth: 10 }));
    expect(library.get('desk')).not.toBeNull();
    expect(images).toHaveLength(40);
  });
});
