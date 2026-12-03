import type { Skin } from '../../../contracts';

export const HORROR_PALETTE = {
  levels: ['#0a0706', '#2b1312', '#4b4429', '#cbb89a'],
  accent: '#b0101a',
} satisfies Skin['horror'];

export const CLAY_PALETTE = {
  wall: { light: '#6a4a63', dark: '#523a52' },
  floor: { light: '#c98f61', dark: '#a8724c' },
  windowFrame: { light: '#fff2da', dark: '#e3cfaa' },
  nightSky: { light: '#3a4f8c', dark: '#22305e' },
  tree: { light: '#3f9a62', dark: '#226640' },
  desk: { light: '#a8683e', dark: '#7a4a2c' },
  monitor: { light: '#8ff0c4', dark: '#45c793' },
  skin: { light: '#ffe1bf', dark: '#e9b48a' },
  badge: { light: '#40305d', dark: '#2b2240', text: '#ffffff' },
  parchment: { light: '#fff0cf', dark: '#d6b982' },
  red: { light: '#ff8a80', dark: '#d33c33' },
  blue: { light: '#a6c8ff', dark: '#4a7fd6' },
  gold: { light: '#fff0a8', dark: '#e0a92c' },
} as const;

export const LIGHTING = {
  shadow: '#1e0a14',
  rim: '#ffe8c7',
  highlight: '#ffffff',
  keyLightX: -0.35,
  keyLightY: -0.4,
  maxGlowRadius: 12,
  shadowAlpha: 0.3,
} as const;

export type ClayGradient = Readonly<{
  light: string;
  dark: string;
}>;
