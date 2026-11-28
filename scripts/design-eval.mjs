#!/usr/bin/env node
// 평가자 JSON을 읽어 통과/미달을 하네스가 다시 계산하고, 미달이면 피드백 문서를 쓴다.
// 사용: node scripts/design-eval.mjs <round> [min=4]
// 출력: 마지막 줄 "SCORES depth=4 craft=3 horror=5 originality=4 round=1 verdict=fail"
// 종료 코드: 0 통과 / 1 미달(docs/reviews/design-eval-<round>.md 작성) / 2 JSON 없음·형식 오류
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const round = Number(process.argv[2]);
const min = Number(process.argv[3] ?? process.env.DESIGN_EVAL_MIN ?? 4);
const file = `docs/reviews/design-eval-${round}.json`;
if (!round || !existsSync(file)) { console.log(`error: ${file} 없음`); process.exit(2); }

let j;
try { j = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.log(`error: JSON 파싱 실패 (${e.message})`); process.exit(2); }

const KEYS = ['depth', 'craft', 'horror', 'originality'];
const s = j.scores ?? {};
for (const k of KEYS) if (!Number.isInteger(s[k]) || s[k] < 1 || s[k] > 5) { console.log(`error: scores.${k} 는 1~5 정수여야 함`); process.exit(2); }

const failed = KEYS.filter((k) => s[k] < min);
const verdict = failed.length === 0 ? 'pass' : 'fail';
console.log(`SCORES ${KEYS.map((k) => `${k}=${s[k]}`).join(' ')} round=${round} verdict=${verdict}`);
if (verdict === 'pass') process.exit(0);

const fails = Array.isArray(j.fails) ? j.fails.slice(0, 5) : [];
const md = `# 디자인 평가 ${round}회차 — 미달 (기준 ${min}점)

점수: ${KEYS.map((k) => `${k} ${s[k]}`).join(' · ')}
미달 기준: ${failed.join(', ')}

## 고칠 것 (이것만 고친다. 범위를 넓히지 않는다)
${fails.length ? fails.map((f, i) => `${i + 1}. **${f.criterion ?? '-'}** · ${f.where ?? '-'} → ${f.fix ?? '-'}`).join('\n') : '- (평가자가 구체 항목을 주지 않음 — RUBRIC.md의 미달 기준 설명과 gallery를 대조해 가장 큰 차이 하나를 고친다)'}

## 참고
- 잘한 점(유지): ${(j.strengths ?? []).join(' / ') || '-'}
- 평가자 메모: ${j.notes ?? '-'}
- 기준표: docs/design/RUBRIC.md · 증거: docs/design/gallery-eval-${round}.png
`;
writeFileSync(`docs/reviews/design-eval-${round}.md`, md);
process.exit(1);
