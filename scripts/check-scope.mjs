#!/usr/bin/env node
// 쓰기 범위 사후 검사 (하네스 쪽 안전장치).
// Kiro의 permissions deny 규칙은 실행 중에 막는다. 하지만 --trust-all-tools 모드에서는 allow 목록 "밖"의 쓰기가
// 막히지 않으므로, 반복이 끝날 때마다 바뀐 파일을 에이전트의 fs_write allow 목록과 대조해 밖에 있는 파일을 출력한다.
// 사용: node scripts/check-scope.mjs <agent> <base-sha>
// 출력: 범위 밖 파일 경로 (한 줄에 하나). 없으면 아무것도 출력하지 않는다. 종료 코드는 항상 0.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import picomatch from 'picomatch';

const [agent, base] = process.argv.slice(2);
if (!agent || !base) process.exit(0);
const root = execSync('git rev-parse --show-toplevel').toString().trim();
const file = join(root, '.kiro/agents', `${agent}.json`);
if (!existsSync(file)) process.exit(0);

let cfg;
try { cfg = JSON.parse(readFileSync(file, 'utf8')); } catch { process.exit(0); }
const rules = cfg?.permissions?.rules ?? [];
const allow = rules.filter((r) => r.capability === 'fs_write' && r.effect === 'allow').flatMap((r) => r.match ?? []);
if (allow.length === 0) process.exit(0); // 범위가 정의되지 않은 에이전트(builder 등)는 검사하지 않는다
const isAllowed = picomatch(allow, { dot: true });

const sh = (c) => { try { return execSync(c, { cwd: root }).toString(); } catch { return ''; } };
const changed = new Set([
  ...sh(`git diff --name-only ${base} HEAD`).split('\n'),
  ...sh('git status --porcelain').split('\n').map((l) => l.slice(3).replace(/^"|"$/g, '').split(' -> ').pop()),
].map((s) => s?.trim()).filter(Boolean));

for (const f of changed) if (!isAllowed(f)) console.log(f);
