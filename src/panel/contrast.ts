export interface ContrastPair {
  readonly name: string;
  readonly foreground: string;
  readonly background: string;
}

/** Core panel token pairs that carry body copy at every haunting level. */
export const panelTokenContrastPairs: readonly ContrastPair[] = [
  { name: 'text on page background', foreground: '#f1e6d6', background: '#120a10' },
  { name: 'muted text on page background', foreground: '#b8a89a', background: '#120a10' },
  { name: 'text on surface', foreground: '#f1e6d6', background: '#2a1a28' },
  { name: 'muted text on surface', foreground: '#b8a89a', background: '#2a1a28' },
  { name: 'text on evergreen status', foreground: '#f1e6d6', background: '#1f7046' },
  { name: 'text on scary status', foreground: '#f1e6d6', background: '#b0101a' },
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
