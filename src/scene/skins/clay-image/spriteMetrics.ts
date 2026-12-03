import type { AgentPose } from '../../../contracts';
import type { ElfAssetName, ElfId } from './library';

export const ELF_SOURCE_WIDTH = 256;
export const ELF_SOURCE_HEIGHT = 384;
export const ELF_ALPHA_THRESHOLD = 16;

export interface SourceRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ElfSpriteMetrics {
  readonly alphaBounds: SourceRect;
  readonly support: SourceRect;
}

type MetricTuple = readonly [
  left: number,
  top: number,
  right: number,
  bottom: number,
  supportY: number,
  supportLeft: number,
  supportRight: number,
];

/** Alpha >= 16 measurements from the SHA-pinned 256x384 PNGs. */
const METRICS = {
  'elf-bell-blocked': [36, 115, 218, 367, 367, 81, 177],
  'elf-bell-celebrate': [48, 113, 207, 355, 355, 67, 187],
  'elf-bell-seated': [47, 105, 208, 366, 366, 76, 178],
  'elf-bell-waiting': [54, 108, 201, 367, 367, 83, 177],
  'elf-bell-working': [55, 111, 199, 367, 367, 120, 168],
  'elf-clove-blocked': [49, 104, 206, 367, 367, 85, 168],
  'elf-clove-celebrate': [52, 104, 203, 355, 355, 73, 184],
  'elf-clove-seated': [45, 87, 208, 365, 365, 79, 174],
  'elf-clove-waiting': [55, 107, 199, 367, 367, 83, 172],
  'elf-clove-working': [53, 92, 202, 367, 367, 78, 122],
  'elf-fir-blocked': [42, 82, 213, 367, 367, 67, 171],
  'elf-fir-celebrate': [44, 53, 210, 355, 355, 74, 185],
  'elf-fir-seated': [44, 60, 210, 365, 365, 69, 186],
  'elf-fir-waiting': [50, 74, 205, 367, 367, 73, 181],
  'elf-fir-working': [49, 57, 205, 367, 367, 67, 114],
  'elf-frost-blocked': [49, 101, 205, 367, 367, 82, 170],
  'elf-frost-celebrate': [36, 89, 219, 355, 355, 71, 176],
  'elf-frost-seated': [47, 78, 208, 366, 366, 80, 177],
  'elf-frost-waiting': [53, 85, 201, 367, 367, 80, 172],
  'elf-frost-working': [50, 87, 204, 367, 367, 83, 122],
  'elf-holly-blocked': [43, 110, 212, 367, 367, 71, 160],
  'elf-holly-celebrate': [49, 74, 206, 355, 355, 67, 185],
  'elf-holly-seated': [45, 79, 208, 365, 365, 69, 182],
  'elf-holly-waiting': [50, 80, 205, 367, 367, 75, 172],
  'elf-holly-working': [52, 88, 202, 367, 367, 70, 111],
  'elf-pip-blocked': [55, 91, 200, 367, 367, 76, 176],
  'elf-pip-celebrate': [56, 116, 198, 355, 355, 73, 180],
  'elf-pip-seated': [56, 103, 199, 365, 365, 75, 178],
  'elf-pip-waiting': [61, 108, 194, 367, 367, 82, 171],
  'elf-pip-working': [59, 101, 196, 367, 367, 74, 118],
  'elf-plum-blocked': [45, 102, 209, 367, 367, 71, 165],
  'elf-plum-celebrate': [41, 104, 214, 355, 355, 70, 174],
  'elf-plum-seated': [37, 82, 218, 366, 366, 68, 168],
  'elf-plum-waiting': [44, 118, 210, 367, 367, 79, 164],
  'elf-plum-working': [45, 97, 210, 367, 367, 109, 154],
  'elf-snow-blocked': [49, 112, 205, 367, 367, 86, 168],
  'elf-snow-celebrate': [42, 82, 212, 355, 355, 65, 180],
  'elf-snow-seated': [41, 64, 214, 367, 367, 84, 169],
  'elf-snow-waiting': [50, 72, 205, 367, 367, 82, 166],
  'elf-snow-working': [49, 78, 206, 367, 367, 78, 119],
} as const satisfies Readonly<Record<ElfAssetName, MetricTuple>>;

export function elfSpriteMetrics(id: ElfId, pose: AgentPose): ElfSpriteMetrics {
  const [left, top, right, bottom, supportY, supportLeft, supportRight] = METRICS[`elf-${id}-${pose}`];
  return {
    alphaBounds: sourceRect(left, top, right, bottom),
    support: sourceRect(supportLeft, supportY, supportRight, supportY),
  };
}

function sourceRect(left: number, top: number, right: number, bottom: number): SourceRect {
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}
