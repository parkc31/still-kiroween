import type { AgentLook, AgentPose, PropKind, SkinContext, Stage } from '../../../contracts';
import { displayModel } from '../../displayModel';
import { clay } from './index';

const LOGICAL_ROOM = { width: 480, height: 300 } as const;
const TILE_RESOLUTION = 4;
const ROOM_AGENT_SCALE = 1.6;
const ROOM_BADGE_SCALE = 1.55;
const ROOM_AGENT_START_X = 124;
const ROOM_AGENT_GAP = 104;
const AGENT_POSES = ['seated', 'working', 'celebrate', 'blocked', 'waiting'] as const satisfies readonly AgentPose[];
const PROP_KINDS = ['scroll', 'board', 'clock'] as const satisfies readonly PropKind[];
const PROP_STAGES = ['cute', 'suspicious', 'scary'] as const satisfies readonly Stage[];
const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

const AGENTS = [
  { agentId: 'scanner', displayName: 'Scanner', model: 'GPT-5.6 Sol', index: 0 },
  { agentId: 'scene', displayName: 'Scene', model: 'Terra', index: 1 },
  { agentId: 'panel', displayName: 'Panel', model: 'Luna', index: 2 },
  { agentId: 'extension', displayName: 'Extension', model: 'Claude Opus', index: 3 },
] as const satisfies readonly AgentLook[];

interface RoundedProtection {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
}

interface PixelLayer {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

interface RoomVariant {
  readonly title: string;
  readonly note: string;
  readonly spread: number;
}

const ROOM_VARIANTS = [
  { title: 'Christmas ready', note: 'Healthy', spread: 0 },
  { title: 'The rot is spreading', note: 'Agents protected', spread: 0.43 },
  { title: 'The whole office is rotting', note: 'Final stage', spread: 1 },
] as const satisfies readonly RoomVariant[];

function elementById(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) throw new Error(`Missing gallery region: ${id}`);
  return element;
}

function createCanvas(width: number, height: number, label: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  return canvas;
}

/** Tile canvas whose backing store is TILE_RESOLUTION× its logical size, so CSS upscaling stays sharp. */
function createSharpTile(width: number, height: number, label: string): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = createCanvas(width * TILE_RESOLUTION, height * TILE_RESOLUTION, label);
  const ctx = canvasContext(canvas);
  ctx.scale(TILE_RESOLUTION, TILE_RESOLUTION);
  return { canvas, ctx };
}

function canvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (context === null) throw new Error(`Canvas 2D is unavailable for “${canvas.ariaLabel}”.`);
  return context;
}

function skinContext(ctx: CanvasRenderingContext2D, reducedMotion: boolean, time = 900): SkinContext {
  return { ctx, t: time, reducedMotion };
}

function createCard(title: string, note: string, canvas: HTMLCanvasElement, className = ''): HTMLElement {
  const card = document.createElement('article');
  card.className = `card ${className}`.trim();
  const label = document.createElement('div');
  label.className = 'card-label';
  const titleNode = document.createElement('span');
  titleNode.textContent = title;
  const noteNode = document.createElement('span');
  noteNode.textContent = note;
  label.append(titleNode, noteNode);
  card.append(canvas, label);
  return card;
}

function paintTileBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = '#443348';
  ctx.fillRect(0, 0, width, height * 0.7);
  ctx.fillStyle = '#8b6048';
  ctx.fillRect(0, height * 0.7, width, height * 0.3);
}

function renderAgentGallery(reducedMotion: boolean): void {
  const target = elementById('agent-gallery');
  for (const look of AGENTS) {
    const divider = document.createElement('div');
    divider.className = 'model-divider';
    divider.textContent = `${look.displayName} · ${displayModel(look.model)}`;
    target.append(divider);
    for (const pose of AGENT_POSES) {
      const { canvas, ctx } = createSharpTile(108, 120, `${look.displayName} agent in ${pose} pose`);
      paintTileBackground(ctx, 108, 120);
      clay.drawAgent(skinContext(ctx, reducedMotion), look, 54, 108, pose, 0.35);
      if (pose === 'blocked') clay.drawMiniGhost(skinContext(ctx, reducedMotion), 82, 42);
      target.append(createCard(pose[0]?.toUpperCase() + pose.slice(1), `hat ${look.index + 1}`, canvas, 'agent-card'));
    }
  }
}

function renderPropGallery(reducedMotion: boolean): void {
  const target = elementById('prop-gallery');
  for (const kind of PROP_KINDS) {
    for (const stage of PROP_STAGES) {
      const { canvas, ctx } = createSharpTile(180, 150, `${kind} rule prop at ${stage} stage`);
      paintTileBackground(ctx, 180, 150);
      clay.drawProp(skinContext(ctx, reducedMotion), kind, 90, 108, stage, stage === 'suspicious' ? 0.48 : 0);
      target.append(createCard(kind, stage, canvas, 'prop-card'));
    }
  }
}

function renderDetailGallery(reducedMotion: boolean): void {
  const target = elementById('detail-gallery');
  const details = [
    { title: 'Model badge', note: 'glitch 0.7', draw: (c: SkinContext) => clay.drawBadge(c, displayModel('GPT-5.6 Sol'), 120, 68, 0.7) },
    { title: 'Mini ghost', note: 'blocked', draw: (c: SkinContext) => clay.drawMiniGhost(c, 120, 88) },
    { title: 'Rot silhouette', note: 'red eyes', draw: (c: SkinContext) => clay.drawSilhouette(c, 120, 120, 1.35) },
  ] as const;
  for (const detail of details) {
    const { canvas, ctx } = createSharpTile(240, 150, detail.title);
    paintTileBackground(ctx, 240, 150);
    detail.draw(skinContext(ctx, reducedMotion));
    target.append(createCard(detail.title, detail.note, canvas));
  }
}

function drawScaled(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  draw: (scaledContext: SkinContext) => void,
  reducedMotion: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  draw(skinContext(ctx, reducedMotion, 1600));
  ctx.restore();
}

function drawOffice(ctx: CanvasRenderingContext2D, reducedMotion: boolean, final: boolean): void {
  const c = skinContext(ctx, reducedMotion, 1600);
  clay.drawBackground(c, LOGICAL_ROOM.width, LOGICAL_ROOM.height);
  clay.drawProp(c, 'scroll', 142, 128, final ? 'scary' : 'cute', 0);
  clay.drawProp(c, 'board', 202, 128, final ? 'scary' : 'suspicious', 0);
  clay.drawProp(c, 'clock', 258, 128, final ? 'scary' : 'cute', 0);
  clay.drawDesk(c, 170, 300);
  AGENTS.forEach((look, index) => {
    const x = ROOM_AGENT_START_X + index * ROOM_AGENT_GAP;
    const pose: AgentPose = index === 1 ? 'working' : index === 3 ? 'blocked' : 'seated';
    drawScaled(ctx, x, 286, ROOM_AGENT_SCALE, (scaledContext) => {
      clay.drawAgent(scaledContext, look, 0, 0, pose, 0.4);
    }, reducedMotion);
    drawScaled(ctx, x, 142, ROOM_BADGE_SCALE, (scaledContext) => {
      clay.drawBadge(scaledContext, displayModel(look.model), 0, 0, final ? 0.9 : 0);
    }, reducedMotion);
  });
  clay.drawMiniGhost(c, 438, 220);
}

function agentProtection(centerX: number): readonly RoundedProtection[] {
  return [
    { x: centerX - 35, y: 160, width: 70, height: 70, radius: 35 },
    { x: centerX - 42, y: 214, width: 84, height: 78, radius: 38 },
  ];
}

function protectedAgentAreas(): readonly RoundedProtection[] {
  return AGENTS.flatMap((_, index) => agentProtection(ROOM_AGENT_START_X + index * ROOM_AGENT_GAP));
}

export function isInsideRoundedProtection(pointX: number, pointY: number, area: RoundedProtection): boolean {
  const radius = Math.min(area.radius, area.width / 2, area.height / 2);
  const nearestX = Math.max(area.x + radius, Math.min(pointX, area.x + area.width - radius));
  const nearestY = Math.max(area.y + radius, Math.min(pointY, area.y + area.height - radius));
  return Math.hypot(pointX - nearestX, pointY - nearestY) <= radius;
}

export function horrorColor(red: number, green: number, blue: number, spotlight: number, threshold: number): string {
  if (red > 135 && red > green * 1.45 && red > blue * 1.4) return clay.horror.accent;
  const luminance = (red * 0.3 + green * 0.59 + blue * 0.11) / 255;
  const adjusted = Math.min(1, Math.pow(luminance, 0.8) * (0.4 + spotlight * 1.5));
  const level = Math.max(0, Math.min(3, Math.floor(adjusted * 3.6 + threshold / 16 - 0.42)));
  return clay.horror.levels[level] ?? clay.horror.levels[0];
}

function shouldPaintEdge(depth: number, threshold: number): boolean {
  if (depth >= 12) return true;
  if (depth >= 0) return threshold < (depth / 12) * 16;
  return depth > -14 && threshold < ((depth + 14) / 14) * 7;
}

function createSilhouetteLayer(reducedMotion: boolean, x: number, y: number, scale: number): PixelLayer {
  const canvas = createCanvas(LOGICAL_ROOM.width, LOGICAL_ROOM.height, 'Masked rot silhouette');
  const ctx = canvasContext(canvas);
  clay.drawSilhouette(skinContext(ctx, reducedMotion), x, y, scale);
  return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
}

function paintHorror(
  ctx: CanvasRenderingContext2D,
  spread: number,
  protectedAreas: readonly RoundedProtection[],
  silhouette: PixelLayer,
): void {
  if (spread <= 0) return;
  const { width, height } = ctx.canvas;
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const center = { x: 142, y: 112 } as const;
  const radius = spread * Math.hypot(width, height);
  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) paintHorrorCell(ctx, pixels, silhouette, x, y, center, radius, protectedAreas);
  }
}

function silhouettePixel(layer: PixelLayer, sampleX: number, sampleY: number): number | null {
  const offsets = [-2, 0, 2] as const;
  const indices = offsets.flatMap((offsetY) => offsets.map((offsetX) => {
    const x = Math.max(0, Math.min(layer.width - 1, sampleX + offsetX));
    const y = Math.max(0, Math.min(layer.height - 1, sampleY + offsetY));
    return (y * layer.width + x) * 4;
  }));
  const red = indices.find((index) => (
    (layer.data[index + 3] ?? 0) > 16
    && (layer.data[index] ?? 0) > (layer.data[index + 1] ?? 0) * 1.45
  ));
  return red ?? indices.find((index) => (layer.data[index + 3] ?? 0) > 16) ?? null;
}

function sampledColor(
  pixels: Uint8ClampedArray,
  silhouette: PixelLayer,
  sampleX: number,
  sampleY: number,
  spotlight: number,
  threshold: number,
): string {
  const pixelIndex = (sampleY * silhouette.width + sampleX) * 4;
  const silhouetteIndex = silhouettePixel(silhouette, sampleX, sampleY);
  if (silhouetteIndex !== null) {
    return horrorColor(silhouette.data[silhouetteIndex] ?? 0, silhouette.data[silhouetteIndex + 1] ?? 0, silhouette.data[silhouetteIndex + 2] ?? 0, 0, threshold);
  }
  return horrorColor(pixels[pixelIndex] ?? 0, pixels[pixelIndex + 1] ?? 0, pixels[pixelIndex + 2] ?? 0, spotlight, threshold);
}

function paintHorrorCell(
  ctx: CanvasRenderingContext2D,
  pixels: Uint8ClampedArray,
  silhouette: PixelLayer,
  x: number,
  y: number,
  center: Readonly<{ x: number; y: number }>,
  radius: number,
  protectedAreas: readonly RoundedProtection[],
): void {
  if (protectedAreas.some((area) => isInsideRoundedProtection(x + 2, y + 2, area))) return;
  const depth = radius - Math.hypot(x - center.x, (y - center.y) * 1.15);
  const threshold = BAYER_4[((Math.floor(y / 4) % 4) * 4) + (Math.floor(x / 4) % 4)] ?? 0;
  if (!shouldPaintEdge(depth, threshold)) return;
  const sampleX = Math.min(ctx.canvas.width - 1, x + 2);
  const sampleY = Math.min(ctx.canvas.height - 1, y + 2);
  const spotlight = Math.max(0, 1 - Math.hypot(x - center.x, y - center.y + 42) / Math.max(1, radius * 0.6));
  ctx.fillStyle = sampledColor(pixels, silhouette, sampleX, sampleY, spotlight, threshold);
  ctx.fillRect(x, y, 4, 4);
}

function renderRoomGallery(reducedMotion: boolean): void {
  const target = elementById('room-gallery');
  for (const variant of ROOM_VARIANTS) {
    const canvas = createCanvas(LOGICAL_ROOM.width, LOGICAL_ROOM.height, variant.title);
    const ctx = canvasContext(canvas);
    drawOffice(ctx, reducedMotion, variant.spread >= 1);
    if (variant.spread > 0) {
      const final = variant.spread >= 1;
      const silhouette = createSilhouetteLayer(reducedMotion, final ? 310 : 181, final ? 256 : 242, final ? 1.25 : 0.9);
      paintHorror(ctx, variant.spread, final ? [] : protectedAgentAreas(), silhouette);
    }
    target.append(createCard(variant.title, variant.note, canvas, 'room-card'));
  }
}

function createDepthSource(subject: 'tree' | 'monitor' | 'agent', reducedMotion: boolean): HTMLCanvasElement {
  const source = createCanvas(LOGICAL_ROOM.width, LOGICAL_ROOM.height, `${subject} depth source`);
  const ctx = canvasContext(source);
  const c = skinContext(ctx, reducedMotion, 1600);
  if (subject === 'agent') {
    paintTileBackground(ctx, source.width, source.height);
    clay.drawAgent(c, AGENTS[0], 180, 268, 'seated', 0.35);
    return source;
  }
  clay.drawBackground(c, source.width, source.height);
  if (subject === 'monitor') clay.drawDesk(c, 320, 218);
  return source;
}

function renderDepthGallery(reducedMotion: boolean): void {
  const crops = [
    { subject: 'tree', title: 'Tree', note: 'shadow + bulbs', x: 28, y: 124 },
    { subject: 'monitor', title: 'Monitor', note: 'AO + screen glow', x: 300, y: 168 },
    { subject: 'agent', title: 'Agent', note: 'rim + contact', x: 140, y: 192 },
  ] as const;
  const target = elementById('depth-gallery');
  for (const crop of crops) {
    const canvas = createCanvas(320, 300, `${crop.title} lighting detail enlarged four times`);
    const source = createDepthSource(crop.subject, reducedMotion);
    canvasContext(canvas).drawImage(source, crop.x, crop.y, 80, 75, 0, 0, 320, 300);
    target.append(createCard(crop.title, crop.note, canvas));
  }
}

function showError(error: unknown): void {
  const errorBox = elementById('gallery-error');
  errorBox.hidden = false;
  errorBox.textContent = error instanceof Error ? `Gallery could not render: ${error.message}` : 'Gallery could not render.';
}

function renderGallery(): void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderAgentGallery(reducedMotion);
  renderPropGallery(reducedMotion);
  renderDetailGallery(reducedMotion);
  renderDepthGallery(reducedMotion);
  renderRoomGallery(reducedMotion);
}

if (typeof document !== 'undefined') {
  try {
    renderGallery();
  } catch (error: unknown) {
    showError(error);
  }
}
