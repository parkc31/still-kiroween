#!/usr/bin/env node
// Kiro 1.0 / CLI V3 형식 훅 (.kiro/hooks/still-kiroween.json, IDE·CLI 공용) → .still-kiroween/hooks.jsonl 에 한 줄 기록.
// PostToolUse:write 때는 src/contracts.ts가 바뀌었는지도 확인해 기록한다(계약은 사람만 고친다).
// 절대 실패하지 않는다: 훅이 에이전트 작업을 막으면 안 된다.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
try {
  const kind = process.argv[2] || 'unknown';
  const sh = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };
  const common = sh('git rev-parse --git-common-dir');
  const home = common ? join(common.endsWith('.git') ? common.slice(0, -4) || '.' : common, '') : '.';
  const dir = join(home, '.still-kiroween'); mkdirSync(dir, { recursive: true });
  const branch = sh('git branch --show-current');
  const contractTouched = kind.startsWith('PostToolUse') && sh('git status --porcelain src/contracts.ts') !== '';
  appendFileSync(join(dir, 'hooks.jsonl'), JSON.stringify({ ts: new Date().toISOString(), hook: kind, branch, contractTouched }) + '\n');
} catch { /* ignore */ }
process.exit(0);
