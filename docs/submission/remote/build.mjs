#!/usr/bin/env node
// Builds paste-ready submission files from the source docs.
// Usage: node docs/submission/remote/build.mjs
// Reads urls.json, writes everything to docs/submission/remote/out/ (generated, not committed).
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const OUT = join(HERE, 'out');
const RAW = 'https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme';
const FFMPEG = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'].find(existsSync) ?? 'ffmpeg';

const urls = JSON.parse(readFileSync(join(HERE, 'urls.json'), 'utf8'));
// Personal details (school email, year) live in private.json, which is never committed.
const PRIVATE = join(HERE, 'private.json');
if (existsSync(PRIVATE)) {
  const priv = JSON.parse(readFileSync(PRIVATE, 'utf8'));
  urls.student = { ...urls.student, ...(priv.student ?? {}) };
}
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

/** Replaces known placeholders. Unknown or still-empty ones stay as [[...]] so check.mjs can flag them. */
function fill(text) {
  const map = {
    '[[dev.to URL]]': urls.blogEn,
    '[[post URL]]': urls.social,
  };
  let out = text;
  for (const [key, value] of Object.entries(map)) if (value) out = out.split(key).join(value);
  return out;
}

const stripComments = (text) => text.replace(/<!--[\s\S]*?-->\n?/g, '');
const after = (text, marker) => {
  const i = text.indexOf(marker);
  if (i < 0) throw new Error(`marker not found: ${marker}`);
  return text.slice(i);
};
const field = (text, label) => {
  const m = text.match(new RegExp(`^- \\*\\*${label}:\\*\\* (.+)$`, 'm'));
  if (!m) throw new Error(`Devpost field not found: ${label}`);
  return m[1].trim();
};
const write = (rel, text) => {
  const p = join(OUT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n');
};

function buildDevpost() {
  const src = fill(read('docs/submission/DEVPOST.md'));
  write('devpost/01-project-name.txt', field(src, 'Project name'));
  write('devpost/02-elevator-pitch.txt', field(src, 'Elevator pitch'));
  write('devpost/03-about-the-project.md', after(src, '## Inspiration'));
  write('devpost/04-built-with.txt', field(src, 'Built with').split(',').map((s) => s.trim()).join('\n'));
  write('devpost/05-try-it-out-links.txt', [urls.demo, urls.repo, urls.release].join('\n'));
  write('devpost/06-video-url.txt', urls.videoEn);
  const writeup = stripComments(read('docs/submission/KIRO_WRITEUP.md'));
  write('devpost/07-how-kiro-was-used.md', after(writeup, '## The short version'));
  write('devpost/08-additional-info.md', additionalInfo());
  write('devpost/09-testing-instructions.txt', testingInstructions());
}

function additionalInfo() {
  const s = urls.student;
  const v = (x) => (x ? x : '[[ASK USER]]');
  return `# Devpost additional questions (map each form question to one line below)

- Category: Costume Contest
- Bonus prizes to enter: Best Student Project, Bonus Blog, Social Blitz
- Public GitHub repository: ${urls.repo}
- Demo video (YouTube, public): ${urls.videoEn}
- Working app URL (no login): ${urls.demo}
- Extension download: ${urls.release}
- Blog post URL (Bonus Blog): ${v(urls.blogEn)}
- Korean version of the blog (extra, not the Bonus Blog URL): ${urls.blogKo || '(optional)'}
- Social post URL (Social Blitz): ${v(urls.social)}
- How Kiro was used: paste devpost/07-how-kiro-was-used.md
- Testing instructions: paste devpost/09-testing-instructions.txt
- Login credentials for judges: none needed
- Registered for Kiroween 2025: ${urls.kiroween2025Registered === null ? '[[ASK USER]]' : urls.kiroween2025Registered ? 'Yes' : 'No'}

## Best Student Project
- LinkedIn: ${v(s.linkedin)}
- Student email: ${v(s.schoolEmail)}
- Year: ${v(s.year)}
- Degree: ${v(s.degree)}
- School: ${v(s.school)}
`;
}

function testingInstructions() {
  return `No login needed.

Web demo: open ${urls.demo}
1. "Haunted demo" is selected. Press "Let it rot" to replay neglect from 0 to the final stage in 20 seconds.
2. Click a prop on the wall to see the ghost's evidence. Click it again to exorcise it.
3. "Christmas ready" shows a repo with no ghosts. "This repository (dogfood)" shows this repo's own scan.

Kiro IDE extension:
1. Download the .vsix from ${urls.release}
2. In Kiro IDE: Extensions -> ... -> Install from VSIX..., pick the file.
3. Open any folder that contains .kiro/. To get a repo with all five ghosts: clone ${urls.repo}, then run "npm ci" and "npm run demo-repo". This creates ../still-kiroween-demo. Open that folder in Kiro IDE.
`;
}

function buildBlogs() {
  const en = fill(read('docs/blog/BLOG_EN.md'));
  const fm = en.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) throw new Error('BLOG_EN front matter missing');
  const body = stripComments(en.slice(fm[0].length)).trim();
  const embed = body.replace(`- Video: ${urls.videoEn}`, `- Video: ${urls.videoEn}\n\n{% embed ${urls.videoEn} %}`);
  const front = fm[1]
    .replace(/^published: .*$/m, 'published: true')
    .replace(/^cover_image: .*$/m, `cover_image: ${RAW}/cover-1000x420.png`);
  write('blog-en/devto-markdown-with-front-matter.md', `---\n${front}\n---\n\n${embed}`);
  write('blog-en/title.txt', front.match(/^title: "?(.*?)"?$/m)[1]);
  write('blog-en/tags.txt', front.match(/^tags: (.*)$/m)[1]);
  write('blog-en/body-devto.md', embed);
  write('blog-en/body-plain.md', body);

  const ko = fill(read('docs/blog/BLOG_KO.md'));
  const title = ko.match(/^# (.+)$/m)[1];
  write('blog-ko/title.txt', title);
  write('blog-ko/tags.txt', 'Kiro\n해커톤\nAI에이전트\n개발도구');
  write('blog-ko/body-velog.md', stripComments(ko.replace(/^# .+\n/, '')).trim());
}

function buildSocialAndVideo() {
  copyFileSync(join(HERE, 'social-linkedin.txt'), join(OUT, 'social/linkedin-post.txt'));
  write('youtube/description.txt', `Still Kiroween is a Kiro IDE extension that finds the rules in your .kiro/ folder that look alive but no longer work, and shows them as ghosts in a Christmas office. The longer a dead rule is ignored, the darker the room gets.

Built for Kiroween 2026 (Costume Contest).

How this video was made: recorded, captioned and edited by a Kiro IDE session (scripted screen recording with ffmpeg and Playwright).
Art: AI-generated with OpenAI's GPT image generation during the hackathon.`);
}

/** Devpost wants 3:2 images up to 5 MB. Crops the 16:10 screenshots to 3:2. */
function buildImages() {
  const ff = (args) => execFileSync(FFMPEG, ['-v', 'error', '-y', ...args]);
  const src = (n) => join(ROOT, 'docs/readme', n);
  const crop = 'crop=1620:1080:54:0';
  ff(['-i', src('stage-2-rotting.png'), '-vf', crop, join(OUT, 'devpost/thumbnail-3x2.png')]);
  ['stage-1-cute', 'stage-2-rotting', 'stage-3-final', 'stage-4-exorcised'].forEach((n, i) =>
    ff(['-i', src(`${n}.png`), '-vf', crop, join(OUT, `devpost/gallery-${i + 1}-${n}.png`)]));
  copyFileSync(src('demo.gif'), join(OUT, 'devpost/gallery-5-demo.gif'));
  const clips = join(ROOT, 'recordings/out/gif');
  if (existsSync(join(clips, 'darkening.mp4')) && existsSync(join(clips, 'exorcise-return.mp4'))) {
    ff(['-i', join(clips, 'darkening.mp4'), '-i', join(clips, 'exorcise-return.mp4'), '-filter_complex',
      '[0:v][1:v]concat=n=2:v=1[c];[c]crop=1728:1080:96:0,scale=1280:-2[v]', '-map', '[v]',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart',
      join(OUT, 'social/linkedin-clip.mp4')]);
  } else {
    console.warn('warn: recordings/out/gif clips not found; attach docs/readme/demo.gif to the LinkedIn post instead');
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'devpost'), { recursive: true });
mkdirSync(join(OUT, 'social'), { recursive: true });
buildDevpost();
buildBlogs();
buildSocialAndVideo();
buildImages();
console.log(`built ${OUT}`);
