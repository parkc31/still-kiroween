import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { AgentLook } from '../../src/contracts';
import { ELF_IDS, ELF_POSES, type ElfId, type ElfPose } from '../../src/scene/skins/clay-image/library';
import {
  ELF_ALPHA_THRESHOLD,
  ELF_SOURCE_HEIGHT,
  ELF_SOURCE_WIDTH,
  elfSpriteMetrics,
  type ElfSpriteMetrics,
} from '../../src/scene/skins/clay-image/spriteMetrics';
import { ELF_CELEBRATE_FLOOR_GAP, ELF_LOGICAL_SCALE, elfSpriteGeometry } from '../../src/scene/skins/clay-image/spriteGeometry';

const PNG_SIGNATURE = '89504e470d0a1a0a';
const BYTES_PER_PIXEL = 4;
const SUPPORT_BAND_HEIGHT = 12;

describe('approved elf sprite metrics', () => {
  it('matches decoded alpha bounds and visible support for all 40 pinned PNGs', () => {
    for (const id of ELF_IDS) {
      for (const pose of ELF_POSES) {
        expect(measurePng(id, pose)).toEqual(elfSpriteMetrics(id, pose));
      }
    }
  });

  it('maps every measured support to the floor while preserving the celebrate gap', () => {
    for (const [index, id] of ELF_IDS.entries()) {
      for (const pose of ELF_POSES) {
        const look: AgentLook = { agentId: id, displayName: id, model: null, index };
        const source = elfSpriteMetrics(id, pose);
        const geometry = elfSpriteGeometry(look, pose, 0, true);
        const visibleSupport = geometry.image.y + source.support.y * ELF_LOGICAL_SCALE;
        const expected = pose === 'celebrate' ? -ELF_CELEBRATE_FLOOR_GAP : 0;

        expect(visibleSupport).toBeCloseTo(expected, 10);
        expect(geometry.contactShadow.y).toBe(0);
        expect(geometry.bounds.width).toBeGreaterThan(0);
        expect(geometry.bounds.height).toBeGreaterThan(0);
      }
    }
  });
});

function measurePng(id: ElfId, pose: ElfPose): ElfSpriteMetrics {
  const url = new URL(`../../src/scene/skins/clay-image/assets/elves/elf-${id}-${pose}.png`, import.meta.url);
  const rows = decodeRgbaPng(readFileSync(url));
  const bounds = alphaBounds(rows);
  const supportY = lastSupportRow(rows);
  const support = supportBounds(rows, supportY);
  return { alphaBounds: bounds, support };
}

function decodeRgbaPng(file: Buffer): readonly Uint8Array[] {
  expect(file.subarray(0, 8).toString('hex')).toBe(PNG_SIGNATURE);
  const chunks = pngChunks(file);
  const ihdr = chunks.find((chunk) => chunk.type === 'IHDR')?.data;
  if (ihdr === undefined) throw new Error('PNG has no IHDR chunk.');
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  if (width !== ELF_SOURCE_WIDTH || height !== ELF_SOURCE_HEIGHT || ihdr[9] !== 6 || ihdr[12] !== 0) {
    throw new Error('Elf PNG must be non-interlaced 256x384 RGBA.');
  }
  const compressed = Buffer.concat(chunks.filter((chunk) => chunk.type === 'IDAT').map((chunk) => chunk.data));
  return unfilterRows(inflateSync(compressed), width, height);
}

interface PngChunk {
  readonly type: string;
  readonly data: Buffer;
}

function pngChunks(file: Buffer): readonly PngChunk[] {
  const chunks: PngChunk[] = [];
  let offset = 8;
  while (offset + 12 <= file.length) {
    const length = file.readUInt32BE(offset);
    const type = file.subarray(offset + 4, offset + 8).toString('ascii');
    chunks.push({ type, data: file.subarray(offset + 8, offset + 8 + length) });
    offset += length + 12;
  }
  return chunks;
}

function unfilterRows(raw: Buffer, width: number, height: number): readonly Uint8Array[] {
  const stride = width * BYTES_PER_PIXEL;
  const rows: Uint8Array[] = [];
  for (let y = 0; y < height; y += 1) {
    const start = y * (stride + 1);
    const filter = raw[start] ?? -1;
    const encoded = raw.subarray(start + 1, start + 1 + stride);
    const previous = rows[y - 1];
    const row = new Uint8Array(stride);
    for (let x = 0; x < stride; x += 1) {
      const left = x >= BYTES_PER_PIXEL ? row[x - BYTES_PER_PIXEL] ?? 0 : 0;
      const up = previous?.[x] ?? 0;
      const upperLeft = x >= BYTES_PER_PIXEL ? previous?.[x - BYTES_PER_PIXEL] ?? 0 : 0;
      row[x] = ((encoded[x] ?? 0) + filterValue(filter, left, up, upperLeft)) & 0xff;
    }
    rows.push(row);
  }
  return rows;
}

function filterValue(filter: number, left: number, up: number, upperLeft: number): number {
  if (filter === 0) return 0;
  if (filter === 1) return left;
  if (filter === 2) return up;
  if (filter === 3) return Math.floor((left + up) / 2);
  if (filter === 4) return paeth(left, up, upperLeft);
  throw new Error(`Unsupported PNG filter ${filter}.`);
}

function paeth(left: number, up: number, upperLeft: number): number {
  const prediction = left + up - upperLeft;
  const leftDistance = Math.abs(prediction - left);
  const upDistance = Math.abs(prediction - up);
  const upperLeftDistance = Math.abs(prediction - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  return upDistance <= upperLeftDistance ? up : upperLeft;
}

function alphaBounds(rows: readonly Uint8Array[]): ElfSpriteMetrics['alphaBounds'] {
  const points = opaquePoints(rows);
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return {
    x: left,
    y: top,
    width: Math.max(...xs) - left + 1,
    height: Math.max(...ys) - top + 1,
  };
}

function lastSupportRow(rows: readonly Uint8Array[]): number {
  return rows.reduce((last, row, y) => opaqueCount(row) >= 2 ? y : last, -1);
}

function supportBounds(rows: readonly Uint8Array[], supportY: number): ElfSpriteMetrics['support'] {
  const band = rows.slice(Math.max(0, supportY - SUPPORT_BAND_HEIGHT + 1), supportY + 1);
  const xs = band.flatMap((row) => opaqueXs(row));
  const left = Math.min(...xs);
  return { x: left, y: supportY, width: Math.max(...xs) - left + 1, height: 1 };
}

function opaquePoints(rows: readonly Uint8Array[]): readonly { x: number; y: number }[] {
  return rows.flatMap((row, y) => opaqueXs(row).map((x) => ({ x, y })));
}

function opaqueXs(row: Uint8Array): number[] {
  return Array.from({ length: ELF_SOURCE_WIDTH }, (_, x) => x)
    .filter((x) => (row[x * BYTES_PER_PIXEL + 3] ?? 0) >= ELF_ALPHA_THRESHOLD);
}

function opaqueCount(row: Uint8Array): number {
  return opaqueXs(row).length;
}
