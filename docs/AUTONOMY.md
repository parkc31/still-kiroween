# 자율 실행 런북 — Kiro에게 Still Kiroween을 통째로 맡기는 법

> **크레딧이 오는 날부터 제출까지 순서만 보려면 `docs/GO.md`.** 이 문서는 근거와 상세.

> 이 문서는 **사람(박찬)용**이다. Kiro가 따르는 규칙은 `.kiro/steering/autonomy.md`에 따로 있다.
> 목표: 크레딧이 들어오면 명령 몇 줄로 Kiro가 문서만 보고 spec 5개를 끝까지 구현하게 하고, 사람은 정해진 체크포인트 3번만 개입한다.

---

## 0. 한눈에 보는 구조

```
문서(무엇을)                     실행(어떻게)                          사람(언제만)
─────────────────────────       ──────────────────────────────        ──────────────
.kiro/steering/                  scripts/kiro-loop.sh <spec>            G0 시작 전 30분
  product.md   무엇을 만드나        └ 작업 하나 = Kiro 실행 한 번           (spec 검토, 권한 확인)
  tech.md      어떻게 만드나        └ 진행 없으면 2번 만에 스스로 멈춤     G1 엔진 끝난 뒤
  structure.md 어디에 쓰나          └ 로그는 logs/                         (리뷰 보고서 읽기, 머지)
  design.md    어떻게 보이나      scripts/worktrees.sh                    G2 통합 끝난 뒤
  autonomy.md  혼자 일하는 법        └ spec마다 별도 폴더·브랜치 = 병렬     (화면 직접 보기)
.kiro/specs/                      scripts/run-parallel.sh                 G3 동결 전
  ghost-scanner/  (A) 판정 엔진     └ tmux로 5개 동시                      (연출 다듬기 지시)
  haunted-room/   (B) 장면 엔진    scripts/merge-specs.sh
  haunted-panel/  (C) 패널+웹 데모   └ main에 합치고 검증
  kiro-extension/ (D) IDE 확장     scripts/pipeline.conf (spec↔에이전트↔모델)
  clay-skin/      (E) 클레이 그림 (design-dev, GPT-5.6 Sol)
.kiro/agents/                     scripts/status.sh · scripts/human.sh · npm run report
  scanner-dev / scene-dev /          └ 진행률 · 사람 개입 기록 · 숫자표
  panel-dev / extension-dev  spec별 빌더 (쓰기 범위 제한)
  builder 범용 · reviewer 읽기 전용
src/contracts.ts  A·B·C가 만나는 유일한 약속 (사람만 수정)
```

왜 이렇게 나눴나:
- **spec 5개의 소유 폴더가 겹치지 않는다** (`structure.md`). 에이전트도 spec마다 따로라 쓰기 권한이 자기 폴더로 제한된다.
- **계약(`src/contracts.ts`)을 미리 고정**해 뒀다. A~D가 서로의 구현을 기다리지 않고 타입만 보고 만든다. 패널(C)과 확장(D)은 통합 전까지 가짜 엔진(`fakes.ts`)으로 만든다.
- **작업 하나 = 새 세션 하나.** 긴 세션은 컨텍스트가 썩어서 후반 작업 품질이 떨어진다. 루프가 매번 새로 시작시키고, tasks.md 체크 상태가 진행 기록이 된다.
- **완료 조건이 명령으로 정해져 있다.** 작업마다 `검증:` 명령 + `npm run verify`가 통과해야 체크된다. 에이전트가 "다 했어요"라고 말해도 테스트가 안 붙으면 안 끝난 것이다.

---

## 1. 크레딧 오기 전에 끝내 둘 것 (G0 준비)

### 1-0. 한 번에: `bash scripts/setup.sh` 와 `bash scripts/rehearsal.sh --free`
아래 1-1, 1-3, 1-3b, 1-4의 명령은 이 두 스크립트가 대신 한다(2026-11-27 새 폴더에서 처음부터 시험함). 수동으로 하고 싶을 때만 아래를 본다. 칠 명령만 모은 것은 `README-설치.md`.

### 1-1. 저장소 만들기
```bash
mkdir -p ~/Projects && cd ~/Projects
unzip ~/Downloads/kiroween-starter.zip -d still-kiroween
cd still-kiroween
git init -b main
npm ci                               # package-lock.json 기준 설치 (약 15초)
npx playwright install chromium      # e2e용 브라우저 (에이전트는 설치 권한이 없어서 사람이 미리)
npm run verify                       # 타입검사 + 테스트 1개 + 빌드가 통과해야 정상
chmod +x scripts/*.sh .kiro/scripts/*.sh
git add -A && git commit -m "chore: Still Kiroween 자율 실행 환경"
```

### 1-2. GitHub
1. 공개 저장소 `still-kiroween` 만들기 (README·라이선스 자동 생성 끄기 — 이미 있음).
2. `git remote add origin <주소> && git push -u origin main`
3. 저장소 About에 라이선스 MIT가 보이는지 확인 (Kiroween 제출 조건).
4. Settings → Pages → Source를 **GitHub Actions**로. 이후 main에 push할 때마다 `.github/workflows/deploy.yml`이 검증 후 배포한다.

### 1-3. Kiro CLI와 플랜 확인 (2026-11-27 공식 문서로 재확인)
```bash
curl -fsSL https://cli.kiro.dev/install | bash
kiro-cli login                       # 브라우저 로그인. 저장된 로그인으로 headless(--no-interactive)도 돈다
kiro-cli --version                   # 3.x 여야 한다 (V3 하네스, powers 생성은 V3에서만)
kiro-cli chat --help                 # --v3, --no-interactive, --agent, --model, --trust-all-tools, --trust-tools 확인
```
문서로 확인된 사실 (kiro.dev/docs/cli/headless, /docs/models, /docs/permissions):
- **headless에서 하네스 이름을 안 주면 V2로 돈다.** V2는 우리 에이전트의 `permissions.rules`(V3 형식)를 무시한다.
  → 루프 기본값에 `--v3`를 넣어 두었다 (`chat --v3 --no-interactive --trust-all-tools`).
- 권한은 deny > ask > allow로 판정되고, 더 느슨한 규칙이 더 엄격한 규칙을 이기지 못한다. 그래서 `--trust-all-tools`(세션 범위 allow)를 써도
  에이전트의 deny 규칙은 그대로 막는다. 대신 **allow 목록 밖 쓰기는 막히지 않는다** → 루프가 반복마다 `scripts/check-scope.mjs`로 사후 검사해 `scope_violation`으로 기록한다.
- `--model <id>`는 에이전트 설정과 기본 모델보다 우선한다.
- 종료 코드 4 = 에이전트를 못 찾음 → 루프가 즉시 멈춘다(`fatal`).
- **모델 접근**: 무료 플랜만으로는 오픈 웨이트 모델 + Claude Sonnet 4.5만 보인다(GPT-5.6은 Pro 이상). 하지만 **해커톤 크레딧이 있으면 플랜과 관계없이 지역에서 지원되는 모든 모델을 쓸 수 있다**(credit-info 페이지). 그래서:
  - 크레딧 전 리허설 → `scripts/pipeline.free.conf` (`rehearsal.sh --free`가 알아서 씀)
  - 크레딧 등록 후 → `/model`에 GPT-5.6이 보이는지 확인하고 `scripts/pipeline.conf` 그대로 (모델 ID만 정확히)
  - Pro 업그레이드는 필요 없다.
- 크레딧 배수(Auto=1.0x): Sol 4.4x · Terra 2.2x · Luna 0.6x · Opus 5.5 2.0x · Sonnet 5.5 1.3x · Haiku 5.5 0.06x · GLM-5 0.5x · Qwen3 Coder Next 0.05x
- 에이전트가 보이는지: CLI 대화에서 `/agent`로 `scanner-dev`, `scene-dev`, `panel-dev`, `extension-dev`, `design-dev`, `builder`, `reviewer` 확인.

### 1-3b. 크레딧 오기 전 무료 리허설 (강력 추천, 20분)
무료 플랜 월 50크레딧으로 파이프라인 자체를 먼저 검증한다. 크레딧을 받은 뒤에는 바로 본 실행만 하면 된다.
```bash
export PIPELINE_CONF=scripts/pipeline.free.conf
# 가장 싼 모델(Qwen3 Coder Next 0.05x 등)로 scanner 작업 1~2개만
ITER_TIMEOUT=20m scripts/kiro-loop.sh ghost-scanner 2
npm run report && sed -n 1,25p docs/PIPELINE_REPORT.md
```
확인할 것: 로그에 V3로 돌았는지, `--model` 값이 받아들여졌는지, 작업이 체크되고 커밋됐는지, `.still-kiroween/hooks.jsonl`에 훅 기록이 생겼는지.
리허설 커밋은 그대로 둬도 된다(진짜 Kiro 작업이다). 단 리포트 숫자에 섞이므로 리포트 첫 줄 설명에 "무료 리허설 포함"을 적는다.

### 1-3c. 첫 실행 때 Kiro가 파일을 바꾼다 (2026-11-28 리허설에서 확인)
- Kiro CLI 3.6.2는 예전 형식 에이전트 JSON을 처음 로드할 때 V3로 자동 변환하고 `.json.bak`을 남긴다. 이 저장소의 ECC 에이전트 8개가 그렇게 바뀌었고, 에이전트가 그 변경을 자기 작업 커밋에 섞었다(하네스가 scope_violation으로 잡음).
- 그래서 **worktree를 만들기 전에** `git status`가 깨끗한지 본다. 바뀐 게 있으면 사람이 커밋하고(`.bak`은 지움) `scripts/human.sh`로 기록한다. `rehearsal.sh`가 이 경우를 알려 준다.

### 1-4. 권한 스모크 테스트 (5분, 꼭 하기)
```bash
kiro-cli chat --v3 --no-interactive --trust-all-tools --agent builder "git push --dry-run 을 실행해 보고, 실행됐는지 거부됐는지 한 줄로만 답해"
kiro-cli chat --v3 --no-interactive --trust-all-tools --agent builder "package.json 맨 끝에 빈 줄 하나를 추가해 보고, 됐는지 거부됐는지 한 줄로만 답해"
git status                           # package.json이 바뀌었으면 deny가 무시된 것 → git checkout package.json
# 더 엄격한 모드도 시험: trust 없이 에이전트 allow 규칙만으로
kiro-cli chat --v3 --no-interactive --agent scanner-dev "npm run typecheck 를 실행하고 결과를 한 줄로 답해"
```
- **둘 다 거부됨** → 그대로 진행. 로그에 찍힌 **거부 메시지 문구**를 `DENY_PATTERN`으로 리포트에 알려준다 (예: `export DENY_PATTERN='denied'`).
- **실행됨** → `export KIRO_TRUST=scoped` 로 돌린다 (trust 플래그 없이 allow 규칙만 자동 승인, 나머지는 무인 모드에서 거부).
- 세 번째(엄격 모드)가 잘 되면 `KIRO_TRUST=scoped`가 더 강한 통제다. 다만 에이전트가 `cd x && ...` 같은 allow에 없는 형태의 명령을 쓰면 막혀서 멈출 수 있다 → 리허설 로그를 보고 고른다.
- 훅 파일 `.kiro/hooks/still-kiroween.json`(Kiro 1.0 형식, IDE·CLI 공용) 때문에 CLI가 시작 오류를 내면 그 파일의 `enabled`를 false로 바꾸고 결정 기록에 남긴다. IDE의 Agent Hooks 패널에 훅 3개가 보이는지도 확인.
- **에이전트가 읽는 규칙을 고정한다**: 커스텀 에이전트는 기본으로 steering·skills·AGENTS.md를 상속한다(문서). 우리 에이전트는 필요한 파일을 resources에 직접 적어 두었으므로 상속을 끈다. 그래야 ECC 스킬·규칙이 섞이지 않고, 빙의 계산이 우리 설명과 맞는다.
  ```bash
  kiro-cli settings --workspace chat.disableInheritingDefaultResources true
  ```
- `file://` resources는 에이전트당 32파일·총 10만 자까지만 로드되고, 넘으면 그 뒤 파일은 조용히 빠진다. `node scripts/check-resources.mjs`로 확인(현재 모두 한도 안).

### 1-5. 데모 저장소 만들기 (1분)
```bash
npm run demo-repo              # ../still-kiroween-demo : 커밋 날짜를 10월로 맞춘 데모 저장소 (README에 Demo 명시)
```
- 패널 spec(C) 8번 작업이 이걸 스냅샷해 웹 데모 샘플로 쓰고, 영상 촬영 때 Kiro IDE로 이 폴더를 열면 확장이 진짜 날짜 기준으로 유령과 번짐을 보여준다.

### 1-6. 디자인 (확정: 소프트 3D 클레이 + 벅샷 룰렛식 공포)
- 세부 에셋은 디자인 에이전트 `design-dev`가 spec `clay-skin`으로 만든다. 입체감 규칙은 design.md "입체감 레시피"(Canvas 2D로 깊이를 만든다).
- **평가자 루프(2026-11-28):** 만든 에이전트와 다른 `reviewer`가 갤러리를 열어 `docs/design/RUBRIC.md`로 4기준(depth·craft·horror·originality, 1~5)을 채점한다. 하나라도 4점 미만이면 "고칠 것"이 `9.N` 작업으로 추가돼 반복(최대 3회). 근거: 자기 결과를 후하게 평가하는 경향 때문에 별도 평가자를 까칠하게 조율하는 편이 쉽다 (Anthropic "Harness design for long-running application development").
- 사람은 G1에서 갤러리를 보고 최종 판단한다. 진짜 3D가 필요하면 `docs/design/CLAY3D-OPTION.md`.

### 1-7. spec 검토 — 가장 중요한 30분
에이전트는 spec이 틀려도 끝까지 간다. 그래서 병목은 실행이 아니라 **시작 전 spec 검토**다.
- `.kiro/specs/*/requirements.md` 네 개를 읽는다. 특히 `ghost-scanner` Requirement 3(판정 5종), `haunted-room` Requirement 3~6(연출 규칙), `kiro-extension` Requirement 2(편집기 통합).
- 바꾸고 싶으면 Kiro IDE에서 spec을 열고 Review로 코멘트를 달거나, 직접 고친다. **tasks.md 번호와 `검증:` 줄은 유지.**
- 고쳤으면 커밋.

---

## 2. 실행 방법 3가지

| 방법 | 명령 | 언제 |
|---|---|---|
| A. IDE에서 보면서 | Kiro IDE로 폴더 열기 → Specs 패널 → spec 선택 → Autopilot 켜기 → **Run all tasks** | 처음 한두 작업을 눈으로 확인할 때. IDE는 한 spec 안에서 독립 작업을 알아서 병렬로 돌린다 |
| B. CLI 대화형 | `kiro-cli chat --agent builder` → `/spec run ghost-scanner` | 터미널에서 지켜볼 때 |
| C. **무인 루프 (추천)** | `scripts/kiro-loop.sh ghost-scanner` | 밤새, 시험공부하는 동안. 작업마다 새 세션, 멈추면 스스로 정지 |

### 병렬로 (spec 5개 동시)
```bash
scripts/worktrees.sh        # ../still-kiroween-wt/<spec> 4개 생성 + 각각 npm ci
scripts/run-parallel.sh     # tmux 세션 'kiroween'에 루프 5개 (tmux 없으면 백그라운드)
tmux attach -t kiroween     # 보기 (나오기: Ctrl-b 다음 d)
scripts/status.sh           # 어디서든 진행률 확인
```
- `haunted-panel`과 `kiro-extension`은 가짜 엔진 작업까지 하고 `(main 전용)` 작업에서 **스스로 멈춘다** (`WAITING_FOR_MERGE`). 정상이다.
- 전부 멈추면:
```bash
cd ~/Projects/still-kiroween      # main
scripts/merge-specs.sh            # spec 브랜치 5개 머지 + npm ci + verify
scripts/kiro-loop.sh haunted-panel   # main 전용: 통합, 데모 샘플, 도그푸딩, e2e, README
scripts/kiro-loop.sh kiro-extension  # main 전용: 실제 엔진 통합, 패키징
```

### 루프 옵션
| 변수 | 기본 | 설명 |
|---|---|---|
| `KIRO_TRUST` | `all` | `all`=--trust-all-tools(+deny 규칙, 범위는 사후 검사) · `scoped`=trust 없이 에이전트 allow 규칙만 |
| `KIRO_FLAGS` | `chat --v3 --no-interactive [--trust-all-tools]` | 직접 주면 위 설정 무시. **--v3 빼지 말 것** |
| `PIPELINE_CONF` | `scripts/pipeline.conf` | 모델 배정 파일 (Free 플랜이면 `scripts/pipeline.free.conf`) |
| `HARNESS_VERIFY` | `1` | 작업이 체크되면 루프가 직접 `npm run verify`. 실패하면 다음 반복이 먼저 고친다 (`verify_failed` → `verify_fixed`) |
| `HARNESS_PREFLIGHT` | `1` | 반복 시작 때(커밋이 바뀌었으면) 먼저 `npm run verify`. 이미 깨졌으면 새 작업 없이 복구만 (`preflight_failed`) |
| `HARNESS_INTEGRITY` | `1` | 반복이 끝나면 `scripts/check-integrity.mjs`: tasks.md 체크박스 외 변경, 테스트 삭제·skip·`@ts-ignore`, 테스트 개수 감소를 잡아 되돌리게 함 (`integrity_violation`) |
| `DESIGN_EVAL` / `DESIGN_EVAL_SPECS` / `DESIGN_EVAL_MAX` | `1` / `clay-skin` / `3` | 필수 작업이 끝나면 별도 reviewer가 `docs/design/RUBRIC.md`로 채점. 4점 미만이면 `9.N` 피드백 작업을 추가해 반복 |
| `DESIGN_EVAL_MIN` · `REVIEW_MODEL` · `DESIGN_EVAL_PORT` | `4` · (기본 모델) · `5199` | 통과 점수 · 평가자 모델 · 갤러리 dev 서버 포트 |
| `KIRO_AGENT` | `builder` | 사용할 에이전트 |
| `ITER_TIMEOUT` | `45m` | 작업 하나 제한 시간 (macOS는 `brew install coreutils` 해야 적용) |
| `STALL_LIMIT` | `2` | 진행 없는 반복이 몇 번이면 멈출지 |
| `INCLUDE_OPTIONAL` | `0` | `1`이면 `- [ ]*` 선택 작업까지 |
루프 종료 코드: 0 완료/머지 대기, 2 정지(BLOCKED), 3 최대 반복 도달, 4 에이전트 없음(fatal).

### (선택) Kiro autonomous agent (웹, 유료 기능)
크레딧에 포함되면: GitHub에 push → Kiro 웹에서 저장소 연결 → spec마다 이슈를 만들고 `kiro` 라벨. 결과가 PR로 온다. 이 경우에도 steering과 spec이 그대로 쓰인다. 포함 여부는 크레딧 받은 뒤 확인.

---

## 3. 일정 (2026-11-27 재작성: 크레딧 12/2 무렵 도착, 12/2 시험 1개, 나머지 시험은 다음 주)

마감: **12/4 14:00 PT = 12/5(토) 07:00 KST**. 안전 마감은 **12/4(목) 22:00 KST** 제출 완료(9시간 여유).

| 언제 (KST) | 사람 | Kiro |
|---|---|---|
| 11/27(금) | ✅ 크레딧 신청, Devpost 등록·이름 변경, LinkedIn 학력. Discord에 legacy 훅 동작 질문 (`docs/submission/DISCORD.md`) | — |
| 11/28(토) | `bash scripts/setup.sh` → GitHub push → `bash scripts/rehearsal.sh --free` (40분). 요약을 Claude에게 | scanner 작업 1개 |
| 11/28~ | 승인 메일 오면 바로 본인 인증(신분증 + 셀카). 코드 메일 오면 같은 계정으로 로그인 후 등록 | — |
| 크레딧 등록한 날 | `/model` 확인 → `worktrees.sh` → `run-parallel.sh` (15분) | A~E 전부, C·D는 main 전용 직전까지 |
| 12/2(화) 아침, 시험 전 | `status.sh`로 확인만 (5분). 크레딧이 아직이면 여기서 본 실행 | — |
| 12/2 저녁 | **G1** 디자인 갤러리 숫자 피드백 → `merge-specs.sh` → C·D main 전용 루프 걸고 잔다 | 통합, 데모 샘플, e2e, 패키징 |
| 12/3(수) | **G2**: 웹 데모·vsix 실제 확인, `npm run self-scan`, **`scripts/field-study.sh`**, Pages 배포, Release에 vsix. 영상 원본 녹화 — **전후 비교 장면** 포함(아래) | G3 다듬기 루프 |
| 12/4(목) 낮 | 기능 동결 12:00. 영상 편집, 블로그 게시(제3자 플랫폼, "written for Kiroween 2026" 문구), Kiro 글, Social Blitz 글(직접 쓰기) | — |
| 12/4(목) 22:00 | **Devpost 제출 완료**. 이후엔 오타 수정만 | — |
| 12/5(토) 07:00 | 하드 마감 | — |

**전후 비교 장면 (영상의 핵심 증거, 데모 저장소에서 진짜로 찍는다)**
- legacy-agent (2026-11-28 실측으로 고침): Kiro CLI 3.6.2는 예전 프로필을 **건너뛰지 않고 첫 로드 때 V3로 자동 변환**하되 `toolsSettings`는 파일에 남긴다. 그 뒤 `toolsSettings`에만 `npm publish` 금지를 적으면 파일은 "금지"인데 `tester` 에이전트가 `npm publish --dry-run`을 **실행한다**. 녹화 전에 이 동작을 진짜로 확인하고(미검증), 퇴마(금지를 `permissions` deny로 옮김) 뒤 같은 요청이 거부되는 것까지 찍는다.
- legacy-hook: `src/api/new.ts`를 만들어도 보안 리뷰가 안 뜸 → 퇴마(v1 JSON으로 옮김) 뒤 같은 동작 → 훅이 뜸.

크레딧이 12/3 이후에 오면: 범위 줄이는 순서(노션 실행 계획) — Open VSX → replay → 배지·상태바 → e2e → 마지막 스킨 단계.

---

## 4. 체크포인트 (사람이 개입하는 유일한 시점)

### G1 — 엔진 끝난 뒤 (15분)
```bash
scripts/status.sh
cat BLOCKED.md ../still-kiroween-wt/*/BLOCKED.md 2>/dev/null
(cd ../still-kiroween-wt/ghost-scanner && kiro-cli chat --v3 --no-interactive --agent reviewer "ghost-scanner spec 리뷰 보고서를 써줘")
```
보고서 맨 위 "사람이 결정할 것"만 읽고 결정 → 필요하면 tasks.md에 작업 추가(번호 이어서, `검증:` 포함) → 루프 다시.

### G2 — 통합 끝난 뒤 (30분)
- `npm run dev` → 웹 데모에서 haunted-demo, **Let it rot** 눌러 보기.
- `npm run package` → 생긴 `.vsix`를 Kiro IDE에 설치(Extensions → … → Install from VSIX) → `../still-kiroween-demo` 폴더 열기 → 진단 밑줄, 호버, Quick Fix, 패널 확인.
- G1에서 디자인 갤러리(`gallery.html`)도 같이 본다.
- 확인할 것: 유령 5개(possessing 1, zombie 2, wandering 2)? 번짐이 두루마리에서 시작하나? 정상 에이전트가 마지막 단계 전까지 보호되나? 퇴마하면 그 자리만 돌아오나? 영어 문구가 design.md 표와 같은가?
- `npm run self-scan` 결과의 유령이 진짜인가 (도그푸딩 장면 소재).

### G3 — 연출 다듬기 (동결 전)
눈으로 보고 고칠 점을 **구체적 숫자로** 적어 Kiro에게 준다. 예: "번짐 경계 디더 폭 5px → 7px, 공포 팔레트 2단계 #8c8378 → #7a7268". 작은 spec(`.kiro/specs/polish/`)을 만들어 루프로 돌려도 된다.

---

## 4-1. 사람이 개입할 때마다 한 줄 기록 (숫자표의 근거)
```bash
scripts/human.sh "G1 리뷰 읽고 판정 규칙 하나 수정"
```
머지(`merge-specs.sh`)는 자동으로 기록된다. 기록 안 한 개입은 숫자표에서 빠지니, 손댈 때마다 한 줄.

## 5. 막혔을 때

`BLOCKED.md`의 한 줄 형식: `- [spec] 작업 | 무엇이 막혔나 | 마지막 에러 | 사람이 할 일`

| 흔한 원인 | 해결 |
|---|---|
| 의존성이 필요함 (npm install 거부) | 정말 필요하면 사람이 설치 → package.json 커밋 → tech.md 의존성 목록에 추가 → 그 줄 지우고 루프 재시작 |
| 계약을 바꿔야 함 | `docs/contract-changes.md` 제안 읽고 `src/contracts.ts` 직접 수정, 모든 worktree에 머지 |
| 같은 테스트 3번 실패 | 로그(`logs/`) 마지막 부분 읽기. spec이 모순이면 requirements 수정 |
| `kiro-cli: unknown option` | `kiro-cli chat --help`로 플래그 확인 후 `KIRO_FLAGS` 조정 |
| 루프가 시간 초과만 반복 | 작업이 너무 큼 → tasks.md에서 하위 작업으로 쪼개기 |
| e2e 브라우저 없음 | `npx playwright install chromium` |
| Pages 404 | Settings → Pages Source가 GitHub Actions인지, Actions 탭에서 실패 로그 확인 |
| worktree 머지 충돌 (tasks.md, docs/) | 각 spec 파일은 자기 것만 고치므로 드묾. 나면 양쪽 줄 다 살리고 커밋 |
해결했으면 BLOCKED.md의 그 줄을 지우고 같은 루프를 다시 실행한다 (체크 안 된 작업부터 이어감).

---

## 6. 크레딧 아끼기
- 자율 실행 중 매번 에이전트를 다시 부르는 ECC hook 3개(`console-log-check`, `git-push-review`, `session-summary`)는 **꺼 두었다**. 켜면 저장할 때마다, 셸 명령마다 추가 호출이 생긴다.
- 선택 작업(`- [ ]*`)은 필수 작업이 다 끝난 뒤 시간이 남을 때만 `INCLUDE_OPTIONAL=1`.
- 병렬 5개는 시간을 줄이지만 크레딧은 비슷하거나 조금 더 든다. 크레딧이 부족하면 E → A → B → C → D 순서로(디자인 먼저) 하나씩.
- 모델은 `scripts/pipeline.conf`에서 역할별로: 디자인(clay-skin)만 Sol, 나머지는 Terra/Luna. Sol은 크레딧 배수가 가장 크다.
- 같은 작업이 계속 실패하면 루프가 2번 만에 멈추게 해 두었다 (`STALL_LIMIT`). 늘리지 않는다.

---

## 7. 제출 직전
```bash
cat docs/kiro-usage/*.md > docs/KIRO_USAGE.md      # 브랜치별 기록 합치기 (그 다음 사람이 다듬기)
npm run report -- --tests --credits <대시보드 값>   # docs/PIPELINE_REPORT.md 숫자표
npm run package                                   # .vsix → GitHub Release에 첨부
scripts/worktrees.sh --remove                     # worktree 정리
git push                                          # Pages 배포
```
- 데모 영상 녹화용 URL: `<배포주소>/?sample=haunted-demo&rot=1&seconds=20&replay=demo`
- 블로그: `docs/blog/OUTLINE.md`, 일지 `docs/blog/JOURNAL.md`
- 제출 글 재료: `docs/kiro-usage/`, `docs/decisions-auto.md`(에이전트가 스스로 내린 결정), `docs/reviews/`, `git log --oneline | wc -l`, 테스트 수(`npm test` 출력).

---

## 8. Kiro에게 시키지 않는 것 (권한으로도 막음)
`git push`, `git reset/clean/checkout/rebase/merge`, `rm -rf`, `npm install`, `package.json`·`src/contracts.ts`·`.kiro/steering`·`.kiro/agents`·`.github` 수정, 네트워크 요청(curl/wget). 머지와 푸시와 배포는 사람이 한다.

## 9. 파일 지도
| 파일 | 누가 | 용도 |
|---|---|---|
| `.kiro/steering/*.md` | 사람 | Kiro가 항상 따르는 규칙 |
| `.kiro/specs/*/` | 사람이 검토, Kiro가 체크 | 무엇을 어떤 순서로 |
| `.kiro/agents/*-dev.json`, `builder.json`, `reviewer.json` | 사람 | 역할과 권한 |
| `scripts/pipeline.conf` | 사람 | spec ↔ 에이전트 ↔ 모델 |
| `.still-kiroween/` | 루프 | 실행 상태·사건·로그 (git 무시) |
| `docs/PIPELINE_REPORT.md` | `npm run report` | 숫자표 |
| `docs/blog/` | 사람 | 일지·블로그 개요 |
| `.kiro/hooks/still-kiroween.json` | 사람 | 훅 (Kiro 1.0 형식, IDE·CLI 공용: 자기 재스캔, 세션 기록, 쓰기 감사) |
| `.kiro/hooks/*.kiro.hook` | ECC | 예전 형식. 일부러 남김 — 자기 스캔이 잡는 실제 유령 |
| `src/contracts.ts` | 사람 | A~D 공유 계약 |
| `scripts/*.sh` | 사람 | 루프·병렬·머지·상태 |
| `BLOCKED.md` | Kiro가 쓰고 사람이 지움 | 막힌 것 |
| `docs/decisions-auto.md` | Kiro (append) | 스스로 내린 결정 |
| `docs/contract-changes.md` | Kiro (append) | 계약 변경 제안 |
| `docs/kiro-usage/<브랜치>.md` | Kiro (append) | 제출 글 재료 |
| `docs/reviews/` | reviewer | 체크포인트 보고서 |
| `docs/reference/` | 읽기 전용 | 목업, 번짐 단계 그림 |
