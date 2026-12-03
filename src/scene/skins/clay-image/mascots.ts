import type { AgentLook, AgentPose } from '../../../contracts';
import type { AssetName } from './library';

export type MascotFamily = 'quill' | 'pebble' | 'spark';
export type PebbleVariant = 'sun' | 'leaf' | 'moon';

const FALLBACK_ORDER: readonly MascotFamily[] = ['pebble', 'quill', 'spark'];

type SourcePoint = Readonly<{ x: number; y: number }>;
type EyePair = readonly [SourcePoint, SourcePoint];

/** Eye centers in the 256×384 pose assets. */
const MASCOT_EYES: Readonly<Record<MascotFamily, Readonly<Record<AgentPose, EyePair>>>> = {
  pebble: {
    seated: [{ x: 106, y: 282 }, { x: 151, y: 282 }],
    working: [{ x: 106, y: 247 }, { x: 150, y: 247 }],
    celebrate: [{ x: 108, y: 250 }, { x: 149, y: 250 }],
    blocked: [{ x: 111, y: 286 }, { x: 147, y: 286 }],
    waiting: [{ x: 105, y: 257 }, { x: 150, y: 257 }],
  },
  quill: {
    seated: [{ x: 105, y: 204 }, { x: 137, y: 204 }],
    working: [{ x: 104, y: 196 }, { x: 145, y: 196 }],
    celebrate: [{ x: 110, y: 193 }, { x: 146, y: 193 }],
    blocked: [{ x: 110, y: 235 }, { x: 145, y: 235 }],
    waiting: [{ x: 105, y: 197 }, { x: 143, y: 197 }],
  },
  spark: {
    seated: [{ x: 102, y: 243 }, { x: 142, y: 243 }],
    working: [{ x: 101, y: 214 }, { x: 142, y: 214 }],
    celebrate: [{ x: 104, y: 207 }, { x: 144, y: 207 }],
    blocked: [{ x: 104, y: 248 }, { x: 143, y: 248 }],
    waiting: [{ x: 103, y: 214 }, { x: 144, y: 214 }],
  },
};

/** Picks the mascot from the running model name; idle agents rotate by index. */
export function mascotFamily(look: AgentLook): MascotFamily {
  const model = (look.model ?? '').toLowerCase();
  if (model.includes('claude')) return 'quill';
  if (model.includes('grok')) return 'spark';
  if (/gpt|sol|terra|luna/u.test(model)) return 'pebble';
  const index = Number.isFinite(look.index) ? Math.abs(Math.trunc(look.index)) : 0;
  return FALLBACK_ORDER[index % FALLBACK_ORDER.length] ?? 'pebble';
}

/** The small charm that tells Sol, Terra and Luna apart on the shared Pebble body. */
export function pebbleVariant(model: string | null): PebbleVariant {
  const text = (model ?? '').toLowerCase();
  if (text.includes('terra')) return 'leaf';
  if (text.includes('luna')) return 'moon';
  return 'sun';
}

export function mascotAsset(family: MascotFamily, pose: AgentPose, haunted = false): AssetName {
  const normal: AssetName = `${family}-${pose}`;
  return haunted ? `${normal}-haunted` : normal;
}

export function mascotEyePoints(look: AgentLook, pose: AgentPose): EyePair {
  return MASCOT_EYES[mascotFamily(look)][pose];
}


export function charmAsset(variant: PebbleVariant): AssetName {
  return `ornament-${variant}`;
}

/** Hat-loop position inside each 256x384 Pebble pose image, where the charm hangs. */
export const PEBBLE_LOOP: Readonly<Record<AgentPose, Readonly<{ x: number; y: number }>>> = {
  seated: { x: 210, y: 158 },
  working: { x: 216, y: 135 },
  celebrate: { x: 210, y: 130 },
  blocked: { x: 217, y: 158 },
  waiting: { x: 201, y: 128 },
};
