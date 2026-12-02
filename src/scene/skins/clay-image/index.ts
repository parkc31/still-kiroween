import type { Skin } from '../../../contracts';
import { clay } from '../clay';
import { drawMascot } from './agent';
import { createImageLibrary, type ImageLibrary } from './library';
import {
  drawBackgroundImage,
  drawDeskImage,
  drawMiniGhostImage,
  drawPropImage,
  drawSilhouetteImage,
} from './room';
import { ASSET_URLS } from './urls';

/**
 * Raster clay skin. Every draw call falls back to the code-drawn clay skin until
 * its image has loaded, so a missing or failed asset never leaves a blank scene.
 */
export function createClayImageSkin(library: ImageLibrary, fallback: Skin = clay): Skin {
  return {
    id: 'clay-image',
    horror: fallback.horror,
    drawBackground: (c, w, h) => {
      if (!drawBackgroundImage(c, library, w, h)) fallback.drawBackground(c, w, h);
    },
    drawProp: (c, kind, x, y, stage, exorcise) => {
      if (!drawPropImage(c, library, kind, x, y, stage, exorcise)) fallback.drawProp(c, kind, x, y, stage, exorcise);
    },
    drawDesk: (c, x, y) => {
      if (!drawDeskImage(c, library, x, y)) fallback.drawDesk(c, x, y);
    },
    drawAgent: (c, look, x, y, pose, frame) => {
      if (!drawMascot(c, library, look, x, y, pose, frame)) fallback.drawAgent(c, look, x, y, pose, frame);
    },
    drawSilhouette: (c, x, y, scale) => {
      if (!drawSilhouetteImage(c, library, x, y, scale)) fallback.drawSilhouette(c, x, y, scale);
    },
    drawBadge: fallback.drawBadge,
    drawMiniGhost: (c, x, y) => {
      if (!drawMiniGhostImage(c, library, x, y)) fallback.drawMiniGhost(c, x, y);
    },
  };
}

export const clayImage: Skin = createClayImageSkin(createImageLibrary(ASSET_URLS));
