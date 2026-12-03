export interface ContrastPair {
  readonly name: string;
  readonly foreground: string;
  readonly background: string;
}

/** Dark chrome token pairs used when the panel reaches the scary threshold. */
export const darkChromeContrastPairs: readonly ContrastPair[] = [
  { name: 'card title', foreground: '#fff2da', background: '#211714' },
  { name: 'model and inactive copy', foreground: '#e8d8c2', background: '#211714' },
  { name: 'section heading', foreground: '#fff2da', background: '#17100e' },
];

export function contrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = relativeLuminance(parseHex(foreground));
  const backgroundLuminance = relativeLuminance(parseHex(background));
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseHex(value: string): readonly [number, number, number] {
  const match = /^#([\da-f]{6})$/i.exec(value);
  if (match === null) throw new Error(`Expected a six-digit hex color, received ${value}.`);
  const hex = match[1]!;
  return [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16)) as [number, number, number];
}

function relativeLuminance(channels: readonly [number, number, number]): number {
  const red = linearize(channels[0]);
  const green = linearize(channels[1]);
  const blue = linearize(channels[2]);
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

function linearize(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}
