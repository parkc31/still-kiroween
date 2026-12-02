import type { AgentLook, AgentPose } from '../../../contracts';
import type { AssetName } from './library';

export type MascotFamily = 'claude' | 'gpt' | 'grok';
export type GptVariant = 'sun' | 'leaf' | 'moon';

const FALLBACK_ORDER: readonly MascotFamily[] = ['gpt', 'claude', 'grok'];

/** Picks the mascot from the running model name; idle agents rotate by index. */
export function mascotFamily(look: AgentLook): MascotFamily {
  const model = (look.model ?? '').toLowerCase();
  if (model.includes('claude')) return 'claude';
  if (model.includes('grok')) return 'grok';
  if (/gpt|sol|terra|luna/u.test(model)) return 'gpt';
  const index = Number.isFinite(look.index) ? Math.abs(Math.trunc(look.index)) : 0;
  return FALLBACK_ORDER[index % FALLBACK_ORDER.length] ?? 'gpt';
}

/** The small charm that tells Sol, Terra and Luna apart on the shared GPT body. */
export function gptVariant(model: string | null): GptVariant {
  const text = (model ?? '').toLowerCase();
  if (text.includes('terra')) return 'leaf';
  if (text.includes('luna')) return 'moon';
  return 'sun';
}

export function mascotAsset(family: MascotFamily, pose: AgentPose): AssetName {
  return `${family}-${pose}`;
}

export function charmAsset(variant: GptVariant): AssetName {
  return `ornament-${variant}`;
}

/** Hat-loop position inside each 256x384 GPT pose image, where the charm hangs. */
export const GPT_LOOP: Readonly<Record<AgentPose, Readonly<{ x: number; y: number }>>> = {
  seated: { x: 210, y: 158 },
  working: { x: 216, y: 135 },
  celebrate: { x: 210, y: 130 },
  blocked: { x: 217, y: 158 },
  waiting: { x: 201, y: 128 },
};
