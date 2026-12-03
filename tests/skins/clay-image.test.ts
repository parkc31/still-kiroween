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
  type ElfAssetName,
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

const EXPECTED_ELF_ASSET_HASHES: Readonly<Record<ElfAssetName, string>> = {
  'elf-holly-seated': 'e5538f2750799923bcad5abca6b3866c4e708e7820c17977f34d8d21a7e2f3d3',
  'elf-holly-working': 'db323c3384c6332d516cba1003bff6e70c2b636f1621ce96284031faecd64b85',
  'elf-holly-celebrate': '133114a772a35cf2096b5d56162d9fbfab16a4ddf72643f48d360c917dc24695',
  'elf-holly-blocked': 'fd0b4ac366dd2bd95c18873854840dc21f23712192ff7a2852e7e41af9c9e069',
  'elf-holly-waiting': '133eaa36f1c2f83b99d81483b8c987bef964c274fe374b85f11b28176acb588d',
  'elf-fir-seated': '7f1071977dbb26e49e8dd8f337d8f06c32638689f8a827ec7f7b75e7d81c0e29',
  'elf-fir-working': 'd390ce7ff1de7a04c7b62c8b6d36f92008e763956620fb8f85d0fc55795bed97',
  'elf-fir-celebrate': '8e1deb543bf3a73ba89276fb1d17e5366fc521a1c0436272ea6eebca2dd1ea8e',
  'elf-fir-blocked': 'd7833c6b8f909161582832c512405fe79e58e8dcf5a64281d34bca52f6ac2b0e',
  'elf-fir-waiting': '5017dc8c57e5f09621b6a0ea505994e55ec9da670e575cfba1c60a5122fed143',
  'elf-clove-seated': '93638d181e11e74f027b8d2ea74c9de57c33db474ce0c2c7912e83efbbd9e6e6',
  'elf-clove-working': 'e153057c1dfd9b65eb5ba2ecc2d49a7b7baa6a29ac77eabb8dcfad53eac76c3a',
  'elf-clove-celebrate': '22cb994eeba591ae0b88e07eda0495f0dcfd341dbd10a629da463dc50d2761a2',
  'elf-clove-blocked': 'd030bf5158c865f3ca2cb2645a618dceb46be5e510d6be615536e645010171b9',
  'elf-clove-waiting': '4beb05146318a7cf29dabeaab47ba4b9b663f966aa79c12132077b897410a59a',
  'elf-frost-seated': 'cd4645c3edd4d49b98a21e2a6493a7e87017c76bb0611d50a18b0ac4cba522e3',
  'elf-frost-working': 'b10ae3150a44ec0dcc2852bd635fb1e80f08d8317c8c55cfa811b594a3ea0dc5',
  'elf-frost-celebrate': '8a2104c315979a36e4662bc8a1f282bf8c9717108326f7bea8303ba96c4cc185',
  'elf-frost-blocked': 'ff9d1ca6053d573d47c709670e017fe66da869dae04c78d3191b832fabc8f1cb',
  'elf-frost-waiting': 'b72eb0b0c06d66bd18303c796349f51c4d71845531880908ae0070a2c5b34a00',
  'elf-plum-seated': '8b669096bd281881ac2e2acf374b27ac65f2684e1b4a6c585aefaa92ba2253d2',
  'elf-plum-working': '665cc2f012e8fb744e8c317a939f6842a25353a1d6f220b7cba491ae9440748f',
  'elf-plum-celebrate': '77d772ae6f098e1a5eac1d1bcb553191d6a274195b4a4603051daee7a8b66d96',
  'elf-plum-blocked': 'db2ec87743ce85b0de32be6cd2a9e2fccfb35dccbb08b298fe6a00739423ed18',
  'elf-plum-waiting': '41c76b46fc437368b8936223327432a42e1e5c59fe449e968200b7b8865f7657',
  'elf-pip-seated': '2a73b56acd0717ebf335b2963d85806f83df62eee3992baf19e027be4a21eea7',
  'elf-pip-working': '65b95694552b9b1d159da8f52672c3b2d22371bc5303e783024399581b41fe19',
  'elf-pip-celebrate': '9d9601b8820f342b248d1e4a6e9f11df32eb899f9694f159e14dd33b0a0a639e',
  'elf-pip-blocked': '1ee057d5d5760682d634dec8b79cb41632a07ef91ba397371e3230c2dc1e8cd0',
  'elf-pip-waiting': 'a6ddbe2fc0a51446b77fdf88e555770456095d8c9d01ac1c359a64937556c60e',
  'elf-bell-seated': 'ee5fe77cd956b07c391275881d76dd14a2a1530a33629ac813ebf5262ff8d2df',
  'elf-bell-working': '1aa8680817bb87d49ed1c1eeba881c94c4398cac5529f9a74a55e5f2e2dee7f2',
  'elf-bell-celebrate': 'bcecbdd2d3f82454488575db866e2a8d630d01e0cc6d02a0e0505b338fa2b403',
  'elf-bell-blocked': 'e58411933a7f95648543b7b667bb79acc7c747af50511c4f723a8170b7d55397',
  'elf-bell-waiting': '9205a62013a58038762fbd9e3014fd2dad51f1787a5d8317538747b7cd033a30',
  'elf-snow-seated': '65a78776e839c1433450dbd9e7705302a6efab759cc00b95e66547b056860f06',
  'elf-snow-working': 'b3edd2e007769bff2dce1f7dd15b3a6c5f0d03d7892ff2539d1c9d9cde08f0ee',
  'elf-snow-celebrate': '8964e9536ae35e4fdd80d1de86229374a2fe1cafe9253a521b69c2b5cdd9e8d6',
  'elf-snow-blocked': '47f0013c61d63fa6746c74c1237de897463d42b69be95ebe09a5328fbf4e6e5d',
  'elf-snow-waiting': '9619df87ce5fa8d338c81591bb4ba96898c819d2fb0610bebe79049c28ce7a4d',
};

function elfAssetHash(name: ElfAssetName): string {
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

  it('pins every named elf pose to its approved image hash', () => {
    expect(Object.keys(EXPECTED_ELF_ASSET_HASHES)).toEqual(ELF_ASSET_NAMES);
    ELF_ASSET_NAMES.forEach((name) => {
      expect(elfAssetHash(name)).toBe(EXPECTED_ELF_ASSET_HASHES[name]);
    });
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

  it('preserves the 256x384 aspect ratio and aligns the measured support row', () => {
    const skin = createClayImageSkin(libraryWith(['elf-fir-working']), clay);
    const scene = context();
    skin.drawAgent(scene.c, look(null, 1), 100, 200, 'working', 0);
    const [call] = drawImages(scene.calls);
    expect(drawImages(scene.calls)).toHaveLength(1);
    expect(call?.args.slice(1)).toEqual([68, 108.25, 64, 96]);
  });

  it('uses the same aligned elf pose under global haunted corruption', () => {
    const skin = createClayImageSkin(libraryWith(['elf-holly-seated']), clay);
    const scene = context();
    skin.drawHauntedAgent(scene.c, look(null, 0), 100, 200, 'seated', 0);
    const [call] = drawImages(scene.calls);
    expect(imageName(call)).toBe('elf-holly-seated');
    expect(call?.args.slice(1)).toEqual([68, 108.75, 64, 96]);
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

  it('draws a restrained contact shadow on the floor independently from sprite lift', () => {
    const skin = createClayImageSkin(libraryWith(['elf-bell-celebrate']), clay);
    const scene = context();
    skin.drawAgentShadow(scene.c, look(null, 6), 100, 200, 'celebrate', 0.25);
    const ellipse = scene.calls.find((call) => call.name === 'ellipse');
    expect(ellipse?.args[1]).toBe(200);
    expect(ellipse?.args[2]).toBeGreaterThanOrEqual(8);
    expect(ellipse?.args[2]).toBeLessThanOrEqual(14);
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
