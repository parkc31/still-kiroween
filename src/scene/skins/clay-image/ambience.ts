import type { SkinContext } from '../../../contracts';

/** Positions measured on bg-room.jpg, in 480x300 logical pixels. */
const BULBS = [
  { x: 102, y: 184.5, radius: 7, color: '255, 107, 94' },
  { x: 59.5, y: 136, radius: 7, color: '255, 107, 94' },
  { x: 96.5, y: 151.5, radius: 7, color: '127, 178, 255' },
  { x: 51, y: 171.5, radius: 7, color: '255, 224, 138' },
  { x: 73, y: 96.5, radius: 11, color: '255, 224, 138' },
] as const;

const PANES = [
  { x: 347, y: 44, width: 42, height: 33 },
  { x: 398, y: 46, width: 42, height: 31 },
  { x: 349, y: 89, width: 40, height: 28 },
  { x: 400, y: 91, width: 40, height: 26 },
] as const;

const FLAKES = 16;

/** Fixed per-flake fraction in 0..1 so flakes are spread but deterministic. */
function spread(index: number, salt: number): number {
  return ((index * 73 + salt * 37) % 97) / 97;
}

function drawTwinkle(c: SkinContext, sx: number, sy: number): void {
  const { ctx } = c;
  BULBS.forEach((bulb, index) => {
    const wave = 0.5 + 0.5 * Math.sin(c.t / 650 + index * 1.9);
    const alpha = 0.16 + 0.44 * wave * wave;
    const x = bulb.x * sx;
    const y = bulb.y * sy;
    const radius = bulb.radius * sx;
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, `rgba(${bulb.color}, ${alpha})`);
    light.addColorStop(1, `rgba(${bulb.color}, 0)`);
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  });
}

function drawSnow(c: SkinContext, sx: number, sy: number): void {
  const { ctx } = c;
  ctx.beginPath();
  for (const pane of PANES) ctx.rect(pane.x * sx, pane.y * sy, pane.width * sx, pane.height * sy);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let index = 0; index < FLAKES; index += 1) {
    const pane = PANES[index % PANES.length] ?? PANES[0];
    const speed = 0.006 + spread(index, 1) * 0.006;
    const fall = (spread(index, 2) * pane.height + c.t * speed) % (pane.height + 4);
    const drift = Math.sin(c.t / 900 + index) * 1.5;
    const x = (pane.x + spread(index, 3) * pane.width + drift) * sx;
    const y = (pane.y - 2 + fall) * sy;
    ctx.beginPath();
    ctx.arc(x, y, (0.8 + spread(index, 4) * 0.5) * sx, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Tree lights breathe and snow falls past the window. Nothing moves under reduced motion. */
export function drawAmbience(c: SkinContext, width: number, height: number): void {
  if (c.reducedMotion || !Number.isFinite(c.t)) return;
  const sx = width / 480;
  const sy = height / 300;
  c.ctx.save();
  c.ctx.globalCompositeOperation = 'lighter';
  drawTwinkle(c, sx, sy);
  c.ctx.restore();
  c.ctx.save();
  drawSnow(c, sx, sy);
  c.ctx.restore();
}
