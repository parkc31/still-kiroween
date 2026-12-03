import type { BadgeMeasureSkin } from '../../badges';
import { drawAgent } from './agent';
import { drawBadge, measureBadge } from './badge';
import { drawMiniGhost, drawSilhouette } from './ghost';
import { HORROR_PALETTE } from './palette';
import { drawProp } from './props';
import { drawBackground, drawDesk } from './room';

export const clay: BadgeMeasureSkin = {
  id: 'clay',
  horror: HORROR_PALETTE,
  drawBackground,
  drawProp,
  drawDesk,
  drawAgent,
  drawSilhouette,
  drawBadge,
  measureBadge,
  drawMiniGhost,
};
