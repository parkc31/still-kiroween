import type { AgentLook, AgentPose, Skin, SkinContext } from '../../../contracts';
import type { AgentGeometrySkin, AgentShadowSkin } from '../../actorLayer';
import { badgeMeasure, type BadgeMeasureSkin } from '../../badges';
import type { PossessedEyeAppearance } from '../../possessedEyes';
import { clay } from '../clay';
import { drawElf, drawElfShadow, drawHauntedElf, drawPossessedElfEyes, measureElf } from './agent';
import { createImageLibrary, type ImageLibrary } from './library';
import { drawDeskImage, drawDeskScreen } from './desk';
import {
  drawBackgroundImage,
  drawMiniGhostImage,
  drawPropImage,
  drawSilhouetteImage,
} from './room';
import { ASSET_URLS } from './urls';

export interface HauntedAgentSkin extends AgentGeometrySkin, AgentShadowSkin, BadgeMeasureSkin {
  drawHauntedAgent(c: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number): void;
  drawPossessedEyes(c: SkinContext, look: AgentLook, x: number, y: number, pose: AgentPose, frame: number, appearance: PossessedEyeAppearance): void;
  drawDeskScreen(c: SkinContext, x: number, y: number, glow: number): void;
}

/** The code-drawn desk is 156 wide with legs 66 below its top; fit it to the 96-wide floor anchor. */
const FALLBACK_DESK_SCALE = 0.62;
const FALLBACK_DESK_LEGS = 67;

function drawFallbackDesk(fallback: Skin, c: SkinContext, x: number, y: number): void {
  c.ctx.save();
  c.ctx.translate(x, y);
  c.ctx.scale(FALLBACK_DESK_SCALE, FALLBACK_DESK_SCALE);
  fallback.drawDesk(c, 0, -FALLBACK_DESK_LEGS);
  c.ctx.restore();
}

/** Raster clay skin with eight indexed elves and code-driven horror overlays. */
export function createClayImageSkin(library: ImageLibrary, fallback: Skin = clay): HauntedAgentSkin {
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
      if (!drawDeskImage(c, library, x, y)) drawFallbackDesk(fallback, c, x, y);
    },
    drawDeskScreen: (c, x, y, glow) => {
      if (library.get('desk') !== null) drawDeskScreen(c, x, y, glow);
    },
    drawAgentShadow: (c, look, x, y, pose, frame) => {
      drawElfShadow(c, library, look, x, y, pose, frame);
    },
    measureAgent: (look, pose, frame, reducedMotion) => (
      measureElf(library, look, pose, frame, reducedMotion)
    ),
    drawAgent: (c, look, x, y, pose, frame) => {
      if (!drawElf(c, library, look, x, y, pose, frame)) fallback.drawAgent(c, look, x, y, pose, frame);
    },
    drawHauntedAgent: (c, look, x, y, pose, frame) => {
      drawHauntedElf(c, library, look, x, y, pose, frame);
    },
    drawPossessedEyes: (c, look, x, y, pose, frame, appearance) => {
      drawPossessedElfEyes(c, library, look, x, y, pose, frame, appearance);
    },
    drawSilhouette: (c, x, y, scale) => {
      if (!drawSilhouetteImage(c, library, x, y, scale)) fallback.drawSilhouette(c, x, y, scale);
    },
    drawBadge: fallback.drawBadge,
    measureBadge: (c, text) => badgeMeasure(fallback, c)(text),
    drawMiniGhost: (c, x, y) => {
      if (!drawMiniGhostImage(c, library, x, y)) fallback.drawMiniGhost(c, x, y);
    },
  };
}

export const clayImage: HauntedAgentSkin = createClayImageSkin(createImageLibrary(ASSET_URLS));
