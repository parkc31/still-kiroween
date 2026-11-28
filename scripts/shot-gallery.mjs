#!/usr/bin/env node
// 갤러리 페이지를 스크린샷으로 저장한다 (평가자의 증거, 사람이 G1에서 보는 파일).
// 사용: node scripts/shot-gallery.mjs <url> <out.png>
// Playwright 브라우저가 없으면 조용히 실패한다 (평가는 계속된다).
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [url, out] = process.argv.slice(2);
if (!url || !out) { console.error('usage: shot-gallery.mjs <url> <out.png>'); process.exit(2); }
mkdirSync(dirname(out), { recursive: true });
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  await p.screenshot({ path: out, fullPage: true });
  console.log(`saved ${out}`);
} finally { await b.close(); }
