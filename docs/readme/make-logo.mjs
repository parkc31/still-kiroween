// Generates the Still Kiroween logo: the Kiro ghost, with 1-bit dithered rot
// creeping in from the top-right corner until it reaches the right eye.
// Deterministic (Bayer matrix + fixed seed). Run: node docs/readme/make-logo.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const OUT = dirname(fileURLToPath(import.meta.url));

// Outer contour of the Kiro ghost (from Kiro.app welcomeDialog/common/media/kiro.svg, viewBox 17x16).
const GHOST =
  'M8.748 1c2.242-.002 4.504 1.351 5.34 3.981l.076.26.1.418c.266 1.263.663 4.441-1.074 7.59l-.001.001c-.506.914-1.444 1.81-2.428 2.209-.498.201-1.134.325-1.764.1a1.959 1.959 0 0 1-.675-.412c-1.03.534-2.183.694-3.132.295a2.313 2.313 0 0 1-1.382-1.612 2.8 2.8 0 0 1-.072-.746c-.534-.049-1.010-.273-1.344-.756a1.965 1.965 0 0 1-.328-1.188c.012-.363.112-.723.273-1.029l.003-.005.285-.537c.067-.13.113-.229.153-.335.153-.424.196-.662.262-1.12l.001-.003.045-.34c.04-.337.067-.665.11-1.044.05-.456.122-.951.268-1.439C4.131 2.458 6.43 1.003 8.748 1Z';
const EYE_L = 'M8.862 7.528c-.523 0-.603-.626-.603-.998 0-.337.06-.602.175-.773.1-.15.246-.226.428-.226.183 0 .342.076.453.23.127.175.194.44.194.769 0 .626-.242.998-.643.998h-.004Z';
const EYE_R = 'M11.017 7.528c-.524 0-.603-.626-.603-.998 0-.337.06-.602.174-.773.1-.15.246-.226.429-.226.182 0 .34.076.452.23.127.175.194.44.194.769 0 .626-.242.998-.642.998h-.004Z';

const SIZE = 1024;
const SCALE = 52;
const TX = 512 - 8.45 * SCALE;
const TY = 512 - 8.3 * SCALE;
const toPx = (x, y) => [TX + x * SCALE, TY + y * SCALE];
const [EYE_X, EYE_Y] = toPx(11.23, 6.62);

const CELL = 32;
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => (v + 0.5) / 16));

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rot density: 1 at the top-right corner, fading out just past the right eye. */
function density(cx, cy) {
  const reach = Math.hypot(SIZE - EYE_X, EYE_Y) * 1.08;
  const d = Math.hypot(SIZE - cx, cy) / reach;
  return Math.max(0, Math.min(1, 1.35 - 1.25 * d));
}

function rotCells(seed) {
  const rand = mulberry32(seed);
  const cells = [];
  for (let gy = 0; gy < SIZE / CELL; gy += 1) {
    for (let gx = 0; gx < SIZE / CELL; gx += 1) {
      const cx = gx * CELL + CELL / 2;
      const cy = gy * CELL + CELL / 2;
      const base = density(cx, cy);
      if (base < 0.06) continue;
      const p = base - (rand() - 0.5) * 0.12;
      if (p > BAYER[gy % 4][gx % 4]) cells.push({ x: gx * CELL, y: gy * CELL, tone: p > 0.8 ? 0 : p > 0.5 ? 1 : 2 });
    }
  }
  return cells;
}

const rects = (cells, palette) =>
  cells.map(({ x, y, tone }) => `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="${palette[tone]}"/>`).join('');

/** Horizontal slices in the rotted area, shifted sideways with a red/cyan split. */
function slices() {
  const bands = [
    { y: 250, h: 22, dx: 26 },
    { y: 318, h: 14, dx: -18 },
    { y: 372, h: 30, dx: 34 },
    { y: 452, h: 12, dx: -22 },
  ];
  return bands
    .map(({ y, h, dx }, i) => {
      const x0 = 560 + i * 18;
      return `<clipPath id="band${i}"><rect x="${x0}" y="${y}" width="${SIZE - x0}" height="${h}"/></clipPath>
<g clip-path="url(#band${i})">
  <rect x="${x0}" y="${y}" width="${SIZE - x0}" height="${h}" fill="#1b0f24"/>
  <use href="#ghost" transform="translate(${dx + 10} 0)" fill="#ff2a4d" opacity="0.85"/>
  <use href="#ghost" transform="translate(${dx - 10} 0)" fill="#3ff0e0" opacity="0.7"/>
  <use href="#ghost" transform="translate(${dx} 0)" fill="#efe6f5"/>
</g>`;
    })
    .join('\n');
}

function logoSvg() {
  const cells = rotCells(20261204);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">
<defs>
  <linearGradient id="tile" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9a4dff"/><stop offset="1" stop-color="#6f35d8"/>
  </linearGradient>
  <clipPath id="tileClip"><rect width="${SIZE}" height="${SIZE}" rx="230"/></clipPath>
  <path id="ghost" d="${GHOST}" transform="translate(${TX} ${TY}) scale(${SCALE})"/>
  <clipPath id="ghostClip"><use href="#ghost"/></clipPath>
  <radialGradient id="glow"><stop offset="0" stop-color="#ff2a3d" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ff2a3d" stop-opacity="0.35"/><stop offset="1" stop-color="#ff2a3d" stop-opacity="0"/></radialGradient>
</defs>
<g clip-path="url(#tileClip)">
  <rect width="${SIZE}" height="${SIZE}" fill="url(#tile)"/>
  ${rects(cells, ['#140a1c', '#2a1538', '#4a2470'])}
  <use href="#ghost" fill="#ffffff"/>
  <g clip-path="url(#ghostClip)">${rects(cells, ['#2e1d3c', '#7a6888', '#cdc2d6'])}</g>
  ${slices()}
  <g transform="translate(${TX} ${TY}) scale(${SCALE})">
    <path d="${EYE_L}" fill="#120a18"/>
    <path d="${EYE_R}" fill="#ff2a3d"/>
  </g>
  <circle cx="${EYE_X}" cy="${EYE_Y}" r="120" fill="url(#glow)"/>
  <circle cx="${EYE_X - 9}" cy="${EYE_Y - 14}" r="9" fill="#ffe3e6"/>
</g>
</svg>`;
}

function bannerSvg(logo) {
  const inner = logo.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 400" width="1280" height="400">
<rect width="1280" height="400" fill="#1a0f22"/>
<svg x="70" y="60" width="280" height="280" viewBox="0 0 ${SIZE} ${SIZE}">${inner}</svg>
<g font-family="-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif">
  <text x="400" y="190" font-size="88" font-weight="800" letter-spacing="4" fill="#f6eee0">STILL KIROWEEN</text>
  <text x="404" y="250" font-size="30" font-weight="500" fill="#c9b8d8">Your .kiro rules look alive. Some of them aren't.</text>
</g>
</svg>`;
}

async function render(browser, svg, file, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace(/width="\d+" height="\d+"/, `width="${width}" height="${height}"`)}</body></html>`);
  await page.screenshot({ path: join(OUT, file), omitBackground: true, clip: { x: 0, y: 0, width, height } });
  await page.close();
}

const logo = logoSvg();
const banner = bannerSvg(logo);
writeFileSync(join(OUT, 'logo.svg'), logo);
writeFileSync(join(OUT, 'banner.svg'), banner);
const browser = await chromium.launch();
await render(browser, logo, 'logo.png', 1024, 1024);
await render(browser, logo, 'logo-128.png', 128, 128);
await render(browser, logo, 'logo-64.png', 64, 64);
await render(browser, banner, 'banner.png', 1280, 400);
await browser.close();
