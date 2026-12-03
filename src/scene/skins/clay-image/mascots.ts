import type { AgentLook, AgentPose } from '../../../contracts';
import type { AssetName } from './library';

export type MascotFamily = 'quill' | 'pebble' | 'spark';
export type PebbleVariant = 'sun' | 'leaf' | 'moon';

const FALLBACK_ORDER: readonly MascotFamily[] = ['pebble', 'quill', 'spark'];
const AGENT_ACCENTS = ['#f08a80', '#8f73c7', '#59c7a5', '#e39a3b', '#6f9ed6', '#d66f9b'] as const;

/** Gives every agent a stable scarf color, including agents sharing one model. */
export function agentAccent(index: number): string {
  const safeIndex = Number.isFinite(index) ? Math.abs(Math.trunc(index)) : 0;
  return AGENT_ACCENTS[safeIndex % AGENT_ACCENTS.length] ?? AGENT_ACCENTS[0];
}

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
