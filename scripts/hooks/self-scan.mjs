#!/usr/bin/env node
// Kiro 1.0 형식 훅(.kiro/hooks/still-kiroween.json, PostFileSave)에서 부른다: .kiro 규칙 파일을 저장하면 이 저장소를 다시 스캔한다.
// 판정 엔진이 아직 없으면 조용히 끝낸다. 크레딧을 쓰지 않는다(AI 호출 없음). 항상 exit 0 — 훅 오류로 작업을 막지 않는다.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
try {
  const root = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim() || '.';
  if (!existsSync(join(root, 'scripts/snapshot.mjs')) || !existsSync(join(root, 'src/scanner/index.ts'))) process.exit(0);
  const r = spawnSync('npm', ['run', '--silent', 'self-scan'], { cwd: root, encoding: 'utf8', timeout: 55_000 });
  const out = (r.stdout || '').trim().split('\n').slice(-12).join('\n');
  if (out) console.log(`[Still Kiroween] after saving ${process.argv[2] ?? 'a rule'}:\n${out}`);
  spawnSync('node', [join(root, 'scripts/hooks/log-hook.mjs'), 'PostFileSave:self-scan'], { cwd: root });
} catch { /* ignore */ }
process.exit(0);
