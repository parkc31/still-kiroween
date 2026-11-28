# GO — 크레딧이 오면 이 문서만 보고 진행한다

> 상세 설명은 `docs/AUTONOMY.md`. 이 문서는 **순서와 판단 기준**만 적는다. 마지막 갱신 2026-11-28.
> 사람이 하는 일은 ① 코드 등록 ② 명령 몇 줄 ③ 체크포인트에서 갤러리 보고 판단, 이 세 가지다.

## 0. 크레딧 오기 전에 끝내 둘 것 (체크리스트)
- [ ] 저장소가 최신이다: `git pull` 후 `git log --oneline | head -3`에 "harness" 커밋이 보인다
- [ ] **`bash scripts/loop-selftest.sh` 마지막 줄이 `SELFTEST PASS`** (가짜 Kiro로 안전장치 4개 점검, 1분, 크레딧 안 씀)
- [ ] `node scripts/check-resources.mjs` 전부 `ok`
- [ ] `git status` 깨끗하다 (Kiro CLI가 첫 실행 때 바꾼 파일은 사람이 먼저 커밋. AUTONOMY 1-3c)
- [ ] 무료 리허설 결과 확인: `.still-kiroween/rehearsal.md`
- [ ] Didit 신원 확인에 쓸 신분증 이름이 Devpost 프로필 이름(Chan Park)과 같다

## 1. 크레딧 도착 → 본 실행 (15분)
| 순서 | 할 일 | 확인 |
|---|---|---|
| 1 | 메일 "Next step for your Kiroween 2026 credit request" → Didit 신원 확인(셀카 + 신분증) | 이름이 Devpost와 같다 |
| 2 | 메일 "Your Kiro Credits for Kiroween 2026"의 코드 링크 열기 (**Kiro 로그인과 같은 계정**) | "Kiroupon successfully redeemed!" · 만료 12/31 |
| 3 | `kiro-cli chat` → `/model` | GPT-5.6 Sol·Terra·Luna가 보인다. 이름이 다르면 `scripts/pipeline.conf` 3열 수정 후 `scripts/human.sh "모델 ID 확인"` |
| 4 | `git status` | 깨끗하다 (아니면 커밋) |
| 5 | `bash scripts/worktrees.sh` | spec 5개 worktree |
| 6 | `bash scripts/run-parallel.sh` | tmux 세션 `kiroween`에 루프 5개 |
| 7 | `bash scripts/status.sh` | 진행률이 올라간다. 이후엔 **공부하러 간다** |

크레딧이 12/2 이후에 오거나 부족하면: AUTONOMY §3의 "범위 줄이는 순서" + 무료 구성 `PIPELINE_CONF=scripts/pipeline.free.conf`.

## 2. 자는 동안 루프가 알아서 하는 일 (믿어도 되는 근거)
각 반복은 새 Kiro 세션이다. 하네스가 에이전트의 말을 믿지 않고 직접 확인한다. 기록은 `.still-kiroween/events.jsonl`.

| 장치 | 언제 | 걸리면 | 이벤트 |
|---|---|---|---|
| 권한 deny | 에이전트가 금지 명령을 시도 | Kiro가 거부 | (로그에서 센다) |
| **시작 전 점검** | 반복 시작 때 커밋이 바뀌었으면 `npm run verify` | 이미 깨졌으면 이번 반복은 **복구만** 한다 | `preflight_failed` |
| 작업 후 verify | 작업이 체크되면 | 실패하면 다음 반복이 먼저 고친다 | `verify_failed` → `verify_fixed` |
| **무결성 검사** | 반복이 끝날 때 | tasks.md 줄 변경(`검증:` 포함), 테스트 삭제·`.skip`·`@ts-ignore`, 테스트 개수 감소 → 되돌리게 한다 | `integrity_violation` |
| 범위 검사 | 반복이 끝날 때 | 허용 폴더 밖 쓰기를 기록 | `scope_violation` |
| 정체 감지 | 진행 없이 2번 | 루프가 스스로 멈추고 `BLOCKED.md`에 적는다 | `stalled` |
| **디자인 평가자** | clay-skin 필수 작업이 끝났을 때 | 별도 reviewer가 `docs/design/RUBRIC.md`로 4기준 채점 → 4점 미만이면 `9.N` 작업을 추가해 반복 (최대 3회) | `design_eval_pass/fail/giveup` |

## 3. 아침에 볼 것 (5분)
```bash
bash scripts/status.sh                      # 진행률·BLOCKED
cat BLOCKED.md ../still-kiroween-wt/*/BLOCKED.md 2>/dev/null
npm run report && sed -n 1,40p docs/PIPELINE_REPORT.md      # 장치별 "몇 번 막았나" 표
```
- 모두 done/waiting → `bash scripts/merge-specs.sh` → `scripts/kiro-loop.sh haunted-panel` → `scripts/kiro-loop.sh kiro-extension` (main 전용 작업).
- BLOCKED가 있으면 §5 표. 직접 고쳤으면 `bash scripts/human.sh "<무엇을 했나>"` (숫자표 근거).

## 4. G1 — 디자인 판단 (12/2 저녁, 15분)
평가자가 통과시켰더라도 **사람이 눈으로 확인**한다 (평가자도 LLM이라 후하게 줄 수 있다).
1. `src/scene/skins/clay/gallery.html`을 `npm run dev`로 열고 `docs/design/gallery-eval-*.png`와 비교한다.
2. `docs/reviews/design-eval-*.json` 점수 변화를 본다 (회차마다 depth가 오르는가).
3. 판단표 (`docs/design/CLAY3D-OPTION.md`):
   - 입체적으로 보임 → **2D 확정**. `scripts/human.sh "G1: 2D 클레이 확정"`.
   - depth만 부족 + 12/3 정오 전 + 크레딧 여유 → 부분 3D(구워 붙이기) 시도. 활성화 절차는 그 문서.
   - 그 외 → 2D로 제출.
4. 고칠 점이 있으면 **숫자로** 적어 `tasks.md`에 작업으로 추가(번호 이어서, `검증:` 포함)하고 루프 재시작. 예: "그림자 불투명도 0.25 → 0.35".

## 5. 막혔을 때 (새 장치 관련)
| 증상 | 원인 | 할 일 |
|---|---|---|
| `preflight_failed`가 같은 spec에서 반복 | 복구 작업이 verify를 못 고침 | 로그(`.still-kiroween/logs/*-preflight.log`) 마지막 40줄을 읽고 직접 고치거나 Claude에게 붙인다 |
| `integrity_violation`이 2번 이상 | 에이전트가 계속 검사를 바꿈 | 그 spec의 requirements가 모순이거나 검증 명령이 불가능한 것. 검증 줄을 사람이 고친다(`human.sh` 기록) |
| `design_eval_skipped` | Playwright 브라우저 없음 / vite 포트 사용 중 / reviewer가 JSON을 안 씀 | `npx playwright install chromium`, `DESIGN_EVAL_PORT=5200` 후 루프 재시작. `docs/reviews/design-eval-*.log` 확인 |
| `design_eval_giveup` | 3회 모두 미달 | G1에서 사람이 판단(§4). `docs/reviews/design-eval-3.md`가 남은 문제 목록 |
| 평가자가 너무 후하거나 까다롭다 | 기준이 안 맞음 | `docs/design/RUBRIC.md`의 앵커 문장을 고치고 `DESIGN_EVAL_MIN=5` 등으로 조정 (사람만 수정 가능) |
| 루프를 도중에 바꾸고 싶음 | — | `HARNESS_PREFLIGHT=0`, `HARNESS_INTEGRITY=0`, `DESIGN_EVAL=0`으로 개별 끈다 (끄면 리포트 숫자에 "끔"이라고 적는다) |

## 6. 제출까지
날짜별 일정과 상세는 `docs/AUTONOMY.md` §3(일정), §4(G2·G3), §7(제출 직전). 제출 글 재료는 `docs/submission/` (CHECKLIST.md부터).
- 12/3: G2(웹 데모·vsix 확인, `npm run self-scan`, 현장 조사 본 실행, 영상 원본 녹화).
- **녹화 전 반드시 확인 (미검증 2건):** ① 자동 변환된 `tester` 에이전트가 `npm publish --dry-run`을 실제로 실행하는지, 퇴마 후 거부되는지 ② Kiro IDE 1.0에서 예전 `.kiro.hook`이 정말 실행되지 않는지. 결과에 따라 영상 문구를 고친다.
- 12/4 22:00 KST 제출 목표 (마감 12/5 07:00 KST).

## 7. Claude에게 이어서 시킬 때 붙여 줄 것
`bash scripts/status.sh` 출력 · `BLOCKED.md` · `docs/PIPELINE_REPORT.md` 위쪽 · (있으면) `docs/reviews/design-eval-*.md`. 저장소 수정은 Chan Park 이름의 패치(`git am`)로 받는다.

## 8. 하지 않는 것
Claude 이름의 커밋·트레일러 · 메일 감시 · 에이전트에게 `git push`·`npm install`·`package.json`·steering·agents·`docs/design/RUBRIC.md` 수정 시키기 · 확인 못 한 숫자를 추정치로 채우기.
