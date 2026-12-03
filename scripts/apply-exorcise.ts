// 리허설용: 스냅샷에서 한 규칙 파일의 퇴마 edits를 계산해 실제 파일에 적용한다 (확장 Quick Fix와 같은 edits).
// 사용: npx vite-node scripts/apply-exorcise.ts <snapshot.json> <저장소 경로> <규칙 파일>
import { readFileSync, writeFileSync } from 'node:fs';
import { exorcise, scan } from '../src/scanner/index';
import type { Exorcism, RepoSnapshot } from '../src/contracts';

const [snapshotPath, repoRoot, ruleFile] = process.argv.slice(2);
if (!snapshotPath || !repoRoot || !ruleFile) {
  console.error('usage: apply-exorcise.ts <snapshot.json> <repo> <rule file>');
  process.exit(2);
}

const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8')) as RepoSnapshot;
const ghost = scan(snapshot).ghosts.find(item => item.ruleFile === ruleFile);
if (ghost === undefined) {
  console.error(`no ghost for ${ruleFile}`);
  process.exit(1);
}

const exorcism = exorcise(ghost, snapshot);
console.log(`title: ${exorcism.title}`);
console.log(`note: ${exorcism.note}`);
const files = [...new Set(exorcism.edits.map(edit => edit.file))];
for (const file of files) applyEdits(`${repoRoot}/${file}`, exorcism.edits.filter(edit => edit.file === file));

function applyEdits(path: string, edits: Exorcism['edits']): void {
  const lines = readFileSync(path, 'utf8').split('\n');
  const next = lines.flatMap((line, index) => {
    const edit = edits.find(item => item.line === index + 1);
    if (edit === undefined) return [line];
    return edit.newText === null ? [] : [edit.newText];
  });
  writeFileSync(path, next.join('\n'));
}
