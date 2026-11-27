#!/usr/bin/env node
// 에이전트 resources(file://)가 Kiro 로드 한도(32파일, 총 100,000자, 파일당 50,000자) 안인지 확인한다.
// 한도를 넘으면 Kiro는 넘친 지점부터 뒤 파일을 조용히 빼므로, 에이전트가 spec을 못 읽는 일이 생긴다.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import picomatch from 'picomatch';
const root = process.cwd();
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name === 'node_modules' || e.name === '.git' ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name).slice(root.length + 1)]);
const all = walk(root);
let bad = 0;
for (const f of readdirSync('.kiro/agents').filter((x) => x.endsWith('.json'))) {
  const cfg = JSON.parse(readFileSync(join('.kiro/agents', f), 'utf8'));
  const res = (cfg.resources ?? []).filter((r) => typeof r === 'string' && r.startsWith('file://')).map((r) => r.slice(7).replace(/^\.\//, ''));
  if (!res.length) continue;
  const files = [...new Set(res.flatMap((p) => (/[*?[{]/.test(p) ? ((m) => all.filter((x) => m(x)))(picomatch(p, { dot: true })) : existsSync(p) ? [p] : [])))];
  const chars = files.reduce((a, p) => a + readFileSync(p, 'utf8').length, 0);
  const big = files.filter((p) => readFileSync(p, 'utf8').length > 50000);
  const ok = files.length <= 32 && chars <= 100000 && !big.length;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'OVER'} ${f.padEnd(26)} ${String(files.length).padStart(2)} files ${String(chars).padStart(6)} chars${big.length ? ' big: ' + big.join(',') : ''}`);
}
process.exit(bad ? 1 : 0);
