// 본 조사 집계: 스냅샷 폴더의 모든 RepoSnapshot에 scan()을 돌려 저장소별·판정별 숫자를 낸다.
// 사용: npx vite-node scripts/field-study-summary.ts <snapshots-dir> <out-dir>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RepoSnapshot, ScanResult } from '../src/contracts';
import * as scanner from '../src/scanner/index';

const [dir, outDir] = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const rows: { repo: string; ghosts: number; codes: Record<string, number>; possessed: number; agents: number; finalStage: number }[] = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const snap = JSON.parse(readFileSync(join(dir, f), 'utf8')) as RepoSnapshot;
  let r: ScanResult;
  try { r = scanner.scan(snap); } catch { continue; }
  const codes: Record<string, number> = {};
  for (const g of r.ghosts) for (const e of g.evidence) codes[e.code] = (codes[e.code] ?? 0) + 1;
  const possessed = new Set(r.ghosts.flatMap((g) => g.possesses)).size;
  const finalStage = r.ghosts.filter((g) => scanner.hauntingAt(g, today).final).length;
  rows.push({ repo: snap.name, ghosts: r.ghosts.length, codes, possessed, agents: r.agents.length, finalStage });
}
const n = rows.length, haunted = rows.filter((r) => r.ghosts > 0).length;
const byCode: Record<string, number> = {};
for (const r of rows) for (const [c, k] of Object.entries(r.codes)) if (k > 0) byCode[c] = (byCode[c] ?? 0) + 1;
writeFileSync(join(outDir, 'results.json'), JSON.stringify({ scannedAt: today, n, haunted, byCode, rows }, null, 2));
const pct = (k: number) => (n ? Math.round((k / n) * 100) : 0);
writeFileSync(join(outDir, 'RESULTS.md'), `# Field study — Still Kiroween on public repos (${today})

Repos scanned: **${n}** (random sample of public, non-fork GitHub repos with a \`.kiro/\` folder, found by code search on 2026-11-27).

| Finding | Repos | % |
|---|---|---|
| At least one ghost | **${haunted}** | **${pct(haunted)}%** |
${Object.entries(byCode).sort((a, b) => b[1] - a[1]).map(([c, k]) => `| ${c} | ${k} | ${pct(k)}% |`).join('\n')}
| A ghost at the final stage today | ${rows.filter((r) => r.finalStage > 0).length} | ${pct(rows.filter((r) => r.finalStage > 0).length)}% |

Method: \`scripts/field-study.sh\` clones each repo, builds a snapshot with \`scripts/snapshot.mjs\`, and runs the same \`scan()\` the extension uses. No AI calls. Repo names are kept in \`results.json\` only for reproducibility; the write-up reports aggregates.
`);
console.log(`scanned ${n}, haunted ${haunted} (${pct(haunted)}%)`);
