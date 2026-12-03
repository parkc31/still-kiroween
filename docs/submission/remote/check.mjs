#!/usr/bin/env node
// Checks the built submission files before and after each publishing step.
// Usage: node docs/submission/remote/check.mjs           (pending URLs are warnings)
//        node docs/submission/remote/check.mjs --final   (pending URLs fail)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out');
const FINAL = process.argv.includes('--final');
const urls = JSON.parse(readFileSync(join(HERE, 'urls.json'), 'utf8'));
// Personal details (school email, year) live in private.json, which is never committed.
const PRIVATE = join(HERE, 'private.json');
if (existsSync(PRIVATE)) {
  const priv = JSON.parse(readFileSync(PRIVATE, 'utf8'));
  urls.student = { ...urls.student, ...(priv.student ?? {}) };
}
const results = [];
const pass = (name) => results.push(['PASS', name]);
const fail = (name, why) => results.push(['FAIL', `${name}: ${why}`]);
const pending = (name, why) => results.push([FINAL ? 'FAIL' : 'TODO', `${name}: ${why}`]);
const read = (rel) => readFileSync(join(OUT, rel), 'utf8');

function files(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

function textChecks() {
  if (!existsSync(OUT)) return fail('build', 'run build.mjs first');
  for (const p of files(OUT).filter((f) => /\.(md|txt)$/.test(f))) {
    const rel = p.slice(OUT.length + 1);
    const text = readFileSync(p, 'utf8');
    const prose = text.replace(/```[\s\S]*?```/g, '');
    if (prose.includes('<!--')) fail(rel, 'contains an HTML comment (usage note)');
    const holes = text.match(/\[\[[^\]]+\]\]/g);
    if (holes) pending(rel, `placeholders left: ${[...new Set(holes)].join(', ')}`);
  }
  const pitch = read('devpost/02-elevator-pitch.txt').trim();
  pitch.length <= 200 ? pass(`elevator pitch ${pitch.length}/200 chars`) : fail('elevator pitch', `${pitch.length} > 200 chars`);
  read('social/linkedin-post.txt').startsWith('#KiroweenHackathon26')
    ? pass('social post starts with #KiroweenHackathon26') : fail('social post', 'must start with #KiroweenHackathon26');
  read('blog-en/body-plain.md').includes('written as part of the Kiroween 2026 hackathon')
    ? pass('English blog has the hackathon sentence') : fail('English blog', 'missing "written as part of the Kiroween 2026 hackathon"');
  read('blog-ko/body-velog.md').includes('Kiroween 2026 해커톤의 일부')
    ? pass('Korean blog has the hackathon sentence') : fail('Korean blog', 'missing hackathon sentence');
  const all = ['devpost/03-about-the-project.md', 'devpost/07-how-kiro-was-used.md', 'blog-en/body-plain.md', 'blog-ko/body-velog.md'].map(read).join('\n');
  for (const n of ['60', '61', '146', '101', '69%']) all.includes(n) ? pass(`number ${n} present`) : fail('numbers', `${n} missing`);
  for (const bad of ['3JWoqTbQq6o', '156 tests', '419 tests', 'GPT-5.6 Sol session']) if (all.includes(bad)) fail('stale text', bad);
  for (const img of ['thumbnail-3x2.png', 'gallery-5-demo.gif']) {
    const p = join(OUT, 'devpost', img);
    if (!existsSync(p)) fail(img, 'missing');
    else statSync(p).size < 5e6 ? pass(`${img} under 5 MB`) : fail(img, 'over 5 MB (Devpost limit)');
  }
}

async function head(url) {
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'user-agent': 'still-kiroween-check' } });
    return res.status;
  } catch (e) {
    return `error ${e.message}`;
  }
}

async function urlChecks() {
  const must = {
    'web demo': urls.demo,
    repo: urls.repo,
    'release (.vsix)': urls.release,
    'English video': `https://www.youtube.com/oembed?url=${urls.videoEn}&format=json`,
    'Korean video': `https://www.youtube.com/oembed?url=${urls.videoKo}&format=json`,
    'blog cover image': 'https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/cover-1000x420.png',
    'blog image (cute)': 'https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/stage-1-cute.png',
    'blog image (final)': 'https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/stage-3-final.png',
  };
  for (const [name, url] of Object.entries(must)) {
    const s = await head(url);
    s === 200 ? pass(`${name} opens (${url})`) : fail(name, `HTTP ${s} for ${url} (a YouTube 401/403 means the video is not public yet)`);
  }
  const later = { 'English blog': urls.blogEn, 'Korean blog': urls.blogKo, 'social post': urls.social, devpost: urls.devpost };
  for (const [name, url] of Object.entries(later)) {
    if (!url) { pending(name, 'URL not set in urls.json yet'); continue; }
    if (name === 'social post') { pass(`${name} URL set (LinkedIn blocks bots; open it in the browser)`); continue; }
    const s = await head(url);
    s === 200 ? pass(`${name} opens`) : fail(name, `HTTP ${s} for ${url}`);
  }
  const st = urls.student;
  for (const k of ['schoolEmail', 'year']) if (!st[k]) pending(`student ${k}`, 'ask the user, then set it in private.json (never commit it)');
  if (urls.kiroween2025Registered === null) pending('Kiroween 2025 registration', 'ask the user (true/false in urls.json)');
}

textChecks();
await urlChecks();
for (const [s, m] of results) console.log(`${s.padEnd(4)} ${m}`);
const failed = results.filter(([s]) => s === 'FAIL').length;
const todo = results.filter(([s]) => s === 'TODO').length;
console.log(`\n${failed ? 'FAILED' : 'OK'}: ${failed} fail, ${todo} todo, ${results.length - failed - todo} pass`);
process.exit(failed ? 1 : 0);
