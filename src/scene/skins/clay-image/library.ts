export const ELF_IDS = [
  'holly', 'fir', 'clove', 'frost', 'plum', 'pip', 'bell', 'snow',
] as const;
export const ELF_POSES = ['seated', 'working', 'celebrate', 'blocked', 'waiting'] as const;

export type ElfId = (typeof ELF_IDS)[number];
export type ElfPose = (typeof ELF_POSES)[number];
export type ElfAssetName = `elf-${ElfId}-${ElfPose}`;

type StaticAsset =
  | 'bg-room' | 'desk' | 'silhouette' | 'mini-ghost'
  | 'prop-scroll' | 'prop-board' | 'prop-clock';

/** Names of every bundled raster asset, matching files in ./assets. */
export type AssetName = StaticAsset | ElfAssetName;

const STATIC_ASSETS: readonly StaticAsset[] = [
  'bg-room', 'desk', 'silhouette', 'mini-ghost',
  'prop-scroll', 'prop-board', 'prop-clock',
];

export const ELF_ASSET_NAMES: readonly ElfAssetName[] = ELF_IDS.flatMap((elf) => (
  ELF_POSES.map((pose): ElfAssetName => `elf-${elf}-${pose}`)
));

export const ASSET_NAMES: readonly AssetName[] = [
  ...STATIC_ASSETS,
  ...ELF_ASSET_NAMES,
];

export interface ImageLibrary {
  /** Returns a loaded image with valid dimensions, or null while loading or failed. */
  get(name: AssetName): CanvasImageSource | null;
}

type ImageFactory = () => HTMLImageElement | null;

const browserImage: ImageFactory = () => (typeof Image === 'undefined' ? null : new Image());

function isReady(image: HTMLImageElement): boolean {
  return image.complete && image.naturalWidth > 0;
}

/**
 * Starts loading every URL immediately. Without a browser `Image` (node tests,
 * failed loads) `get` keeps returning null so the caller can fall back.
 */
export function createImageLibrary(
  urls: Readonly<Record<AssetName, string>>,
  create: ImageFactory = browserImage,
): ImageLibrary {
  const images = new Map<AssetName, HTMLImageElement>();
  for (const name of ASSET_NAMES) {
    const image = create();
    if (image === null) continue;
    image.decoding = 'async';
    image.src = urls[name];
    images.set(name, image);
  }
  return {
    get(name) {
      const image = images.get(name);
      return image !== undefined && isReady(image) ? image : null;
    },
  };
}
