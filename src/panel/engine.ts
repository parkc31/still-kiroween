import type { CreateSceneFn, ExorciseFn, HauntingAtFn, ScanFn, Skin } from '../contracts';
import { exorcise as createExorcism, hauntingAt as calculateHaunting, scan as scanSnapshot } from '../scanner';
import { createScene as createProductionScene } from '../scene';
import { clayImage } from '../scene/skins/clay-image';
import { placeholderSkin } from '../scene/skins/placeholder';

const preferredSkin: Skin | null = clayImage;
const sceneSkin = preferredSkin ?? placeholderSkin;

/** The panel's only scanner and scene integration boundary. */
export const scan: ScanFn = scanSnapshot;
export const hauntingAt: HauntingAtFn = calculateHaunting;
export const exorcise: ExorciseFn = createExorcism;
export const createScene: CreateSceneFn = (canvas) => createProductionScene(canvas, sceneSkin);
