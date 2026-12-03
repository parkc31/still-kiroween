import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AgentLook, SkinContext } from '../../src/contracts';
import { clay } from '../../src/scene/skins/clay';
import { createClayImageSkin } from '../../src/scene/skins/clay-image';
import { elfAsset, elfId } from '../../src/scene/skins/clay-image/elves';
import {
  ASSET_NAMES,
  ELF_ASSET_NAMES,
  ELF_IDS,
  ELF_POSES,
  createImageLibrary,
  type AssetName,
  type ImageLibrary,
} from '../../src/scene/skins/clay-image/library';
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
const imageName = (call: CanvasCall | undefined): unknown => (
  (call?.args[0] as { name?: unknown } | undefined)?.name
);

function elfAssetHash(name: string): string {
  const url = new URL(`../../src/scene/skins/clay-image/assets/elves/${name}.png`, import.meta.url);
  return createHash('sha256').update(readFileSync(url)).digest('hex');
}

describe('clay image skin elf cast', () => {
  it('declares eight unique elf identities in approved manifest order', () => {
    expect(ELF_IDS).toEqual([
      'holly', 'fir', 'clove', 'frost', 'plum', 'pip', 'bell', 'snow',
    ]);
    expect(new Set(ELF_IDS).size).toBe(8);
  });

  it('assigns elves by stable agent index and wraps after eight', () => {
    expect(Array.from({ length: 10 }, (_, index) => elfId(look(null, index)))).toEqual([
      'holly', 'fir', 'clove', 'frost', 'plum', 'pip', 'bell', 'snow', 'holly', 'fir',
    ]);
    expect(elfId(look('GPT-5.6 Sol', -1))).toBe('snow');
  });

  it('keeps one elf identity across all five agent states', () => {
    const agent = look('GPT-5.6 Terra', 4);
    expect(ELF_POSES.map(() => elfId(agent))).toEqual(Array.from({ length: 5 }, () => 'plum'));
    expect(ELF_POSES.map((pose) => elfAsset(elfId(agent), pose))).toEqual([
      'elf-plum-seated',
      'elf-plum-working',
      'elf-plum-celebrate',
      'elf-plum-blocked',
      'elf-plum-waiting',
    ]);
  });

  it('declares 40 elf pose URLs and one URL for every runtime asset', () => {
    expect(ELF_ASSET_NAMES).toHaveLength(40);
    expect(new Set(ELF_ASSET_NAMES).size).toBe(40);
    expect(ELF_ASSET_NAMES.every((name) => ASSET_URLS[name].includes(`/elf-`))).toBe(true);
    expect(Object.keys(ASSET_URLS).sort()).toEqual([...ASSET_NAMES].sort());
    expect(ASSET_NAMES).toHaveLength(47);
  });

  it('ships distinct seated and waiting art and five unique poses per elf', () => {
    const hashesByElf = ELF_IDS.map((id) => {
      const hashes = ELF_POSES.map((pose) => elfAssetHash(elfAsset(id, pose)));
      return { id, hashes };
    });
    const duplicatePoseIds = hashesByElf
      .filter(({ hashes }) => new Set(hashes).size !== ELF_POSES.length)
      .map(({ id }) => id);
    const seatedWaitingCollisions = hashesByElf
      .filter(({ hashes }) => hashes[0] === hashes[4])
      .map(({ id }) => id);
    const allHashes = hashesByElf.flatMap(({ hashes }) => hashes);

    expect(duplicatePoseIds).toEqual([]);
    expect(seatedWaitingCollisions).toEqual([]);
    expect(new Set(allHashes).size).toBe(ELF_ASSET_NAMES.length);
  });
});

describe('clay image skin drawing', () => {
  it('maps every state to its matching pose image', () => {
    const names = ELF_POSES.map((pose) => elfAsset('clove', pose));
    const skin = createClayImageSkin(libraryWith(names), clay);
    const drawn = ELF_POSES.map((pose) => {
      const scene = context();
      skin.drawAgent(scene.c, look(null, 2), 100, 200, pose, 0);
      return imageName(drawImages(scene.calls)[0]);
    });
    expect(drawn).toEqual(names);
  });

  it('preserves the 256x384 aspect ratio and floor anchor at logical 64x96', () => {
    const skin = createClayImageSkin(libraryWith(['elf-fir-working']), clay);
    const scene = context();
    skin.drawAgent(scene.c, look(null, 1), 100, 200, 'working', 0);
    const [call] = drawImages(scene.calls);
    expect(drawImages(scene.calls)).toHaveLength(1);
    expect(call?.args.slice(1)).toEqual([68, 108, 64, 96]);
  });

  it('uses the same aligned elf pose under global haunted corruption', () => {
    const skin = createClayImageSkin(libraryWith(['elf-holly-seated']), clay);
    const scene = context();
    skin.drawHauntedAgent(scene.c, look(null, 0), 100, 200, 'seated', 0);
    const [call] = drawImages(scene.calls);
    expect(imageName(call)).toBe('elf-holly-seated');
    expect(call?.args.slice(1)).toEqual([68, 108, 64, 96]);
    expect(scene.calls.some((entry) => entry.name === 'ellipse')).toBe(false);
  });

  it('does not paint an elf image before its pose has loaded', () => {
    const skin = createClayImageSkin(libraryWith([]), clay);
    const scene = context();
    skin.drawHauntedAgent(scene.c, look(null, 0), 100, 200, 'seated', 0);
    expect(drawImages(scene.calls)).toHaveLength(0);
  });

  it('stands still when reduced motion is requested', () => {
    const skin = createClayImageSkin(libraryWith(['elf-pip-celebrate']), clay);
    const draw = (frame: number) => {
      const fake = createFakeContext();
      skin.drawAgent({ ctx: fake.ctx, t: 0, reducedMotion: true }, look(null, 5), 50, 150, 'celebrate', frame);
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
    expect(images).toHaveLength(47);
  });
});
