#!/usr/bin/env node
// 하네스 무결성 검사 — 에이전트가 "통과"를 만들려고 검사 자체를 건드렸는지 잡는다.
// 사용: node scripts/check-integrity.mjs <baseSha> [headRef=HEAD]
// 출력: 위반 한 줄에 하나 ("종류<TAB>내용"). 없으면 아무것도 출력하지 않는다. 종료 코드는 항상 0.
//
// 잡는 것 (Anthropic "Effective harnesses for long-running agents": 에이전트는 완료 표시만 바꾸고 작업 목록·테스트는 건드리지 못한다)
//  1. tasks.md: 체크박스 외의 변경 (줄 삭제·수정·추가, '검증:' 줄 포함)
//  2. 테스트 파일 삭제
//  3. 추가된 줄의 .skip / .only / .todo / xit / xdescribe / @ts-ignore / @ts-nocheck
//  4. 테스트 케이스(it/test) 개수가 순감소
// 못 잡는 것: expect 약화, 테스트 안의 조건 완화. 이건 reviewer와 G1 사람 검토 몫이다.
import { execFileSync } from 'node:child_process';

const [base, head = 'HEAD'] = process.argv.slice(2);
if (!base) { console.error('usage: check-integrity.mjs <baseSha> [headRef]'); process.exit(0); }

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const out = [];
const v = (kind, detail) => out.push(`${kind}\t${detail}`);

const isTestFile = (p) => /(^|\/)(tests?|e2e)\//.test(p) && /\.(test|spec|e2e)\.[cm]?[tj]sx?$/.test(p);
const isTasks = (p) => /^\.kiro\/specs\/[^/]+\/tasks\.md$/.test(p);
const SKIP = /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\bx(?:it|describe)\s*\(|@ts-ignore|@ts-nocheck/;
const CASE = /^\s*(?:it|test)(?:\.each\([^)]*\))?\s*\(/;

let diff = '';
try { diff = git('diff', '-U0', '--no-color', '--find-renames', `${base}`, head); } catch { process.exit(0); }

// 파일별 hunk의 제거/추가 줄 수집
const files = new Map(); // path -> {removed:[], added:[{line,text}]}
let cur = null; let curNew = 0; let oldPath = null;
const entry = (p) => files.get(p) ?? files.set(p, { removed: [], added: [] }).get(p);
for (const raw of diff.split('\n')) {
  if (raw.startsWith('--- ')) { const p = raw.slice(4); oldPath = p === '/dev/null' ? null : p.replace(/^a\//, ''); continue; }
  if (raw.startsWith('+++ ')) { const p = raw.slice(4); cur = p === '/dev/null' ? (oldPath ? entry(oldPath) : null) : entry(p.replace(/^b\//, '')); continue; }
  const h = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(raw);
  if (h) { curNew = Number(h[1]); continue; }
  if (!cur) continue;
  if (raw.startsWith('-')) cur.removed.push(raw.slice(1));
  else if (raw.startsWith('+')) { cur.added.push({ line: curNew, text: raw.slice(1) }); curNew++; }
}

// 1. tasks.md — 체크박스만 바뀌었는지
const norm = (s) => s.replace(/^(\s*- )\[[ xX]\]/, '$1[?]').trimEnd();
for (const [p, f] of files) {
  if (!isTasks(p)) continue;
  const pool = new Map();
  for (const a of f.added) pool.set(norm(a.text), (pool.get(norm(a.text)) ?? 0) + 1);
  for (const r of f.removed) {
    const k = norm(r); const n = pool.get(k) ?? 0;
    if (n > 0) pool.set(k, n - 1); else v('tasks-edited', `${p}: 줄이 바뀌거나 지워짐 → ${r.trim().slice(0, 80)}`);
  }
  for (const [k, n] of pool) if (n > 0) v('tasks-edited', `${p}: 줄이 추가됨 → ${k.trim().slice(0, 80)}`);
}

// 2. 테스트 파일 삭제
let names = '';
try { names = git('diff', '--name-status', '--find-renames', base, head); } catch { /* ignore */ }
for (const l of names.split('\n')) {
  const [st, p] = l.split('\t');
  if (st === 'D' && p && isTestFile(p)) v('test-deleted', p);
}

// 3·4. 건너뛰기 표식, 테스트 개수
let removedCases = 0; let addedCases = 0;
for (const [p, f] of files) {
  for (const a of f.added) if (SKIP.test(a.text) && (isTestFile(p) || p.startsWith('src/'))) v('test-bypass', `${p}:${a.line} → ${a.text.trim().slice(0, 80)}`);
  if (!isTestFile(p)) continue;
  removedCases += f.removed.filter((t) => CASE.test(t)).length;
  addedCases += f.added.filter((a) => CASE.test(a.text)).length;
}
if (removedCases > addedCases) v('test-count', `테스트 케이스가 ${removedCases - addedCases}개 순감소 (제거 ${removedCases}, 추가 ${addedCases})`);

if (out.length) console.log(out.join('\n'));
