import type { Skin } from '../../../contracts';
import { drawAgent } from './agent';
import { drawBadge } from './badge';
import { drawMiniGhost, drawSilhouette } from './ghost';
import { HORROR_PALETTE } from './palette';
import { drawProp } from './props';
import { drawBackground, drawDesk } from './room';

export const clay: Skin = {
  id: 'clay',
  horror: HORROR_PALETTE,
  drawBackground,
  drawProp,
  drawDesk,
  drawAgent,
  drawSilhouette,
  drawBadge,
  drawMiniGhost,
};
