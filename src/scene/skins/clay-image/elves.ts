import type { AgentLook, AgentPose } from '../../../contracts';
import { ELF_IDS, type ElfAssetName, type ElfId } from './library';

export { ELF_IDS, type ElfId } from './library';

type SourcePoint = Readonly<{ x: number; y: number }>;
type EyePair = readonly [SourcePoint, SourcePoint];

/** Eye centers measured in the 256×384 elf pose assets. */
const ELF_EYES: Readonly<Record<ElfId, Readonly<Record<AgentPose, EyePair>>>> = {
  holly: {
    seated: [{ x: 108, y: 207 }, { x: 145, y: 205 }],
    working: [{ x: 110, y: 218 }, { x: 147, y: 217 }],
    celebrate: [{ x: 112, y: 201 }, { x: 148, y: 200 }],
    blocked: [{ x: 101, y: 246 }, { x: 138, y: 244 }],
    waiting: [{ x: 108, y: 207 }, { x: 145, y: 205 }],
  },
  fir: {
    seated: [{ x: 110, y: 216 }, { x: 150, y: 212 }],
    working: [{ x: 114, y: 206 }, { x: 154, y: 204 }],
    celebrate: [{ x: 112, y: 195 }, { x: 151, y: 193 }],
    blocked: [{ x: 105, y: 237 }, { x: 145, y: 234 }],
    waiting: [{ x: 110, y: 216 }, { x: 150, y: 212 }],
  },
  clove: {
    seated: [{ x: 112, y: 219 }, { x: 148, y: 218 }],
    working: [{ x: 116, y: 214 }, { x: 153, y: 213 }],
    celebrate: [{ x: 112, y: 215 }, { x: 149, y: 215 }],
    blocked: [{ x: 110, y: 244 }, { x: 148, y: 244 }],
    waiting: [{ x: 112, y: 219 }, { x: 148, y: 218 }],
  },
  frost: {
    seated: [{ x: 108, y: 202 }, { x: 146, y: 200 }],
    working: [{ x: 111, y: 207 }, { x: 148, y: 204 }],
    celebrate: [{ x: 110, y: 206 }, { x: 147, y: 205 }],
    blocked: [{ x: 111, y: 235 }, { x: 148, y: 231 }],
    waiting: [{ x: 108, y: 202 }, { x: 146, y: 200 }],
  },
  plum: {
    seated: [{ x: 108, y: 206 }, { x: 145, y: 208 }],
    working: [{ x: 102, y: 199 }, { x: 140, y: 197 }],
    celebrate: [{ x: 105, y: 198 }, { x: 143, y: 197 }],
    blocked: [{ x: 103, y: 225 }, { x: 141, y: 220 }],
    waiting: [{ x: 108, y: 206 }, { x: 145, y: 208 }],
  },
  pip: {
    seated: [{ x: 111, y: 214 }, { x: 149, y: 212 }],
    working: [{ x: 114, y: 216 }, { x: 151, y: 213 }],
    celebrate: [{ x: 111, y: 219 }, { x: 148, y: 218 }],
    blocked: [{ x: 111, y: 225 }, { x: 149, y: 225 }],
    waiting: [{ x: 111, y: 214 }, { x: 149, y: 212 }],
  },
  bell: {
    seated: [{ x: 108, y: 219 }, { x: 149, y: 219 }],
    working: [{ x: 109, y: 219 }, { x: 145, y: 219 }],
    celebrate: [{ x: 111, y: 208 }, { x: 148, y: 208 }],
    blocked: [{ x: 109, y: 235 }, { x: 146, y: 230 }],
    waiting: [{ x: 112, y: 209 }, { x: 149, y: 206 }],
  },
  snow: {
    seated: [{ x: 107, y: 195 }, { x: 149, y: 195 }],
    working: [{ x: 114, y: 208 }, { x: 151, y: 207 }],
    celebrate: [{ x: 109, y: 191 }, { x: 147, y: 192 }],
    blocked: [{ x: 112, y: 234 }, { x: 149, y: 228 }],
    waiting: [{ x: 109, y: 188 }, { x: 147, y: 188 }],
  },
};

/** Assigns one stable elf identity by agent index, cycling after the eighth elf. */
export function elfId(look: AgentLook): ElfId {
  const integer = Number.isFinite(look.index) ? Math.trunc(look.index) : 0;
  const index = ((integer % ELF_IDS.length) + ELF_IDS.length) % ELF_IDS.length;
  return ELF_IDS[index] ?? 'holly';
}

export function elfAsset(id: ElfId, pose: AgentPose): ElfAssetName {
  return `elf-${id}-${pose}`;
}

export function elfEyePoints(look: AgentLook, pose: AgentPose): EyePair {
  return ELF_EYES[elfId(look)][pose];
}
