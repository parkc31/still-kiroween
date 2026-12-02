import type { CreateSceneFn, ExorciseFn, HauntingAtFn, ScanFn } from '../contracts';
import { createFakeScene, fakeExorcise, fakeHauntingAt, fakeScan } from './fakes';

/**
 * The panel's only scanner and scene integration boundary.
 * Task 8 replaces these fake implementations with the production engines.
 */
export const scan: ScanFn = fakeScan;
export const hauntingAt: HauntingAtFn = fakeHauntingAt;
export const exorcise: ExorciseFn = fakeExorcise;
export const createScene: CreateSceneFn = createFakeScene;
