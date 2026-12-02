const FAMILIES = ['claude', 'gpt', 'grok'] as const;
const POSES = ['seated', 'working', 'celebrate', 'blocked', 'waiting'] as const;

type StaticAsset =
  | 'bg-room' | 'desk' | 'silhouette' | 'mini-ghost'
  | 'prop-scroll' | 'prop-board' | 'prop-clock'
  | 'ornament-sun' | 'ornament-leaf' | 'ornament-moon';

/** Names of every bundled raster asset, matching files in ./assets. */
export type AssetName = StaticAsset | `${(typeof FAMILIES)[number]}-${(typeof POSES)[number]}`;

const STATIC_ASSETS: readonly StaticAsset[] = [
  'bg-room', 'desk', 'silhouette', 'mini-ghost',
  'prop-scroll', 'prop-board', 'prop-clock',
  'ornament-sun', 'ornament-leaf', 'ornament-moon',
];

export const ASSET_NAMES: readonly AssetName[] = [
  ...STATIC_ASSETS,
  ...FAMILIES.flatMap((family) => POSES.map((pose): AssetName => `${family}-${pose}`)),
];

export interface ImageLibrary {
  /** Returns a fully decoded image, or null while it is loading or failed. */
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
