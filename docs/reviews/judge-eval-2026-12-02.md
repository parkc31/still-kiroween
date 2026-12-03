# 심사위원 관점 평가 — Still Kiroween (2026-12-02 KST 저녁, main `556b222`)

평가자: 해커톤 심사위원 + 개발자 도구 제품 리뷰어 역할. 기준: `.kiro/steering/hackathon.md`(심사 5개 기준, 제출 필수 조건, 공개 문구 규칙), `.kiro/steering/product.md`.
교차 검증: 같은 세션에서 깨끗한 컨텍스트의 `reviewer` 에이전트에게 a~e 주장의 반증을 맡겼다. a, b, c, e(Quick Fix)는 사실로, d는 구현된 것으로 확인했다. 같은 날 작성된 `docs/reviews/product-audit-2026-12-02.md`와도 결론이 같다.

## 요약 (총평 3줄)
- 아이디어와 화풍은 상위권이다. "죽었는데 살아 있는 척하는 규칙 = 유령"이라는 비유가 정확하고, Kiro 1.0/CLI V3 형식 변경이라는 실제 문제를 겨냥한다(필드 조사: hook이 있는 저장소의 82%에 pre-1.0 hook).
- 하지만 **지금 공개된 것은 11/28 골격**이다(82커밋이 push되지 않음). 확장의 핵심 기능인 **Quick Fix가 연결되지 않았고**, 도그푸딩 화면은 **dead-path 증거 34건이 전부 오탐**이다. 제품 원칙 1번 "화면은 거짓말하지 않는다"가 무너진다.
- 남은 36시간에 새 기능은 필요 없다. 이미 만든 것을 **공개하고, 연결하고, 정직하게 맞추면** 상위권 경쟁이 가능하다. 지금 상태 그대로 제출하면 1단계(실행 가능 여부) 심사에서 불리하다.

## 실행한 검증
| 명령 / 확인 | 결과 |
|---|---|
| `npm run verify` | 통과. Test Files 67, **Tests 333 passed**, vite build, build:ext 완료. 번들 경고 1개: JS 640 kB(gzip 191 kB) |
| `npm run e2e` | **1 passed**(`e2e/panel.spec.ts:12`, 7.0s) |
| `npx vite preview` + Playwright | 샘플 3개, Let it rot(10s·21s), 캐릭터 호버/클릭, 유령 선택→Exorcise, `?replay=demo`, 380px 폭. 콘솔 에러·경고 **0건** |
| `npx vite-node scripts/self-scan-summary.ts` (읽기 전용) | 유령 14개. legacy-agent 8, legacy-hook 1, **dead-path 34건(전부 오탐)** |
| `curl https://parkc31.github.io/still-kiroween/` | 200. 하지만 번들 `index-Ddj1pQsq.js`는 로컬(`index-DMI-N6mt.js`)과 다른 예전 빌드. 마지막 Actions 실행은 11/28 |
| GitHub API `repos/parkc31/still-kiroween` | public, MIT 인식. `description: null`. 공개 README는 "This README is a placeholder" |
| GitHub API `releases` | `[]`(릴리스 없음) |
| `git status -sb` | `main...origin/main [82 ahead]` |
| `still-kiroween-0.1.0.vsix` | 12/2 13:53에 빌드됨. 이미지 스킨 이전 버전이고 png 에셋이 없다. 다시 빌드해야 한다 |

## 기준별 점수와 근거

### 1. Potential Impact — 6/10
- (+) 문제가 실제로 있고 숫자로 뒷받침된다. `docs/field-study/README.md`에 따르면 공개 저장소 150개 표본에서 hook이 있는 저장소의 82%, 에이전트 JSON이 있는 저장소의 71%가 예전 형식을 쓴다. 출처는 Kiro 공식 문서(`tech.md`)와 CLI 3.6.2 실측이다.
- (+) "금지라고 적혀 있지만 실제로는 허용"(legacy-agent scary)은 보안 사고로 바로 이어지는 사례라 설득력이 크다.
- (−) 실제 저장소에서 쓰면 오탐이 많다. 백틱 안의 `console.log`, `@playwright/test`, `.skip`, `then.type`을 없는 경로로 잡는다(`src/scanner/detect/deadPath.ts:81`). 파워유저는 첫 5분 안에 신뢰를 잃는다.
- (−) 본 조사(`scripts/field-study.sh`, RESULTS.md)를 아직 돌리지 않았다. DEVPOST의 `[[main study]]`가 비어 있다. dead-path 오탐을 고치지 않고 돌리면 숫자가 부풀려진다.

### 2. Technological Implementation — 6/10
- (+) 순수 함수 엔진, 결정성, fast-check 속성 테스트, 333개 테스트, e2e, 웹과 확장이 같은 번들을 쓰는 구조, 그리고 spec 5개 병렬 + 하네스 재검증(`docs/PIPELINE_REPORT.md`: 58/59 작업, 67세션, 518 hook 실행). Kiro 사용 깊이는 대회 상위권이다.
- (−) **확장 Quick Fix가 미연결**이다. `src/extension/extension.ts:253`의 `getExorcism`은 항상 `null`을 돌려주고, `:263`은 "This ghost has no automatic exorcism yet."만 띄우며, `:272`의 패널 `exorcise`는 `false`다. README·DEVPOST·영상 1:35가 내세우는 기능이고 product.md의 Must 항목인데, `tasks.md`는 완료로 체크돼 있다.
- (−) 판정 정확도: dead-path 오탐(위), zero-match(wandering)가 에이전트에 빙의함(화면에 "api-style.md → API Dev"). product.md 빙의 규칙 (5)와 계약 주석 `src/contracts.ts:60`을 어긴다.
- (−) `tests/scene/perf.test.ts`(평균 4ms 상한)는 부하가 높을 때 실패한 기록이 있다(`docs/kiro-usage/main.md` surprise). Pages 배포 워크플로가 `npm run verify`를 돌리므로 배포가 막힐 수 있다.

### 3. Design — 7/10
- (+) 클레이 화풍의 완성도가 높다. christmas-ready 화면(`/tmp/judge-christmas-ready.png`)은 그대로 썸네일로 써도 된다. 디더링 번짐, 소품에서 캐릭터로 이어지는 오염 실, 호버 말풍선 "planner / Possessed by code-style.md", 퇴마 diff + Copy fix/Undo까지 상호작용이 이어진다.
- (−) 레이아웃이 섞여 있다. 1440px에서 본문은 640px 기둥인데 EXORCISM과 WEB DEMO 패널만 화면 전체 폭이다(`/tmp/judge-detail.png`). 핵심 버튼 "Let it rot"은 첫 화면(900px) 아래에 있어 스크롤해야 보인다.
- (−) 이야기 곡선이 약하다. haunted-demo는 열자마자 "65% haunted"로 어둡고, 21초 뒤 100%가 돼도 화면 차이가 작다(빨간 테두리와 "The whole office is rotting" 정도). 소품이 약 30px로 작아 무엇이 유령인지 읽기 어렵다.
- (−) 잡음이 많다. PIPELINE 카드가 전부 "Idle · No task assigned · 0/0"이다(dogfood는 15장이 이어짐). 재생 중에는 한국어 작업명("8. 갤러리 스크린샷 저장")이 화면에 나와 "앱 화면 문구는 영어" 규칙을 어긴다. 유령 목록에는 증거 종류(dead-path 등)가 표시되지 않는다.

### 4. Innovation / Idea — 8/10
- (+) "Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive"라는 위치 잡기가 분명하다. 규칙 → 에이전트 빙의 그래프는 다른 출품작에서 보기 어렵다.
- (+) 메타 구조가 좋다. "규칙이 에이전트를 조종한다"는 제품과 "규칙으로 에이전트를 통제해 만들었다"는 제작 방식이 같은 주제를 말한다. 자기 저장소에서 진짜 유령(ECC 에이전트 8개의 legacy-agent, legacy-hook 1개)을 찾는다.
- (−) 이 메타 구조가 오히려 공격받을 수 있다. 자기 steering이 말하는 "정상 에이전트 보호"가 12/2 사람 결정으로 폐기됐는데(`docs/decisions-auto.md`, `src/scene/render.ts:63` `protectedAreas: []`), README와 DEVPOST는 아직 보호된다고 말한다. 자기 규칙이 유령이 된 셈이다.

### 5. Presentation — 4/10 (현재 공개 상태 기준. 고치면 7~8)
- (−) 공개 저장소 README가 자리표시자다. Pages는 11/28 골격이고, Release `.vsix`와 영상이 없다.
- (−) `docs/submission/DEVPOST.md`와 `KIRO_WRITEUP.md`에 `[[...]]` 자리표시자가 20개 넘게 남아 있다. `package.json`의 `repository.url`은 `https://github.com/<you>/still-kiroween`이다.
- (−) README의 스크린샷 4장은 `.gitignore:6`의 `e2e/screenshots/*.png` 때문에 GitHub에서 깨진 이미지가 된다. Open VSX 링크도 자리표시자다.
- (−) 이야기와 숫자가 어긋난다. 글은 "deny rules block…"을 강조하는데 리포트는 "Commands denied 0"이다. "Human interventions 2"인데 실제로는 이미지 스킨, 공포 레이어, 배치 같은 큰 작업이 루프 밖에서 사람 지시로 이뤄졌다(`docs/kiro-usage/main.md`). 영상 대본 1:15는 Won't 항목인 "시간 슬라이더"를 쓴다.

**합계 31/50.** 공개·연결·정직성 문제를 고치면 38~40 수준으로 볼 수 있다.

## 제출 필수 조건 체크
| 조건 | 판정 | 근거 |
|---|---|---|
| OSI 라이선스 파일 | 통과 | `LICENSE`(MIT, © 2026 Park Chan). GitHub API가 `spdx_id: MIT`로 인식 |
| 저장소 About에 라이선스 표시 | 통과(설명은 미흡) | MIT는 표시됨. `description: null`이라 About 문구 없음 |
| `/.kiro`가 gitignore되지 않음 | 통과 | `git check-ignore .kiro/steering/product.md` → 무시 안 됨. `git ls-files .kiro` 94개(specs 15개) |
| 공개 저장소에 전체 소스 | **미통과** | origin/main이 82커밋 뒤처짐. 공개 README가 자리표시자 |
| 실행 가능한 앱 URL | **미통과(내용)** | URL은 200이지만 11/28 빌드. 판정 엔진·클레이 스킨이 없는 상태 |
| README 링크: 데모 | 실제 URL(내용은 구버전) | `README.md:5` |
| README 링크: 영상 | **없음** | README에 영상 링크 자체가 없음 |
| README 링크: 확장 설치 | **자리표시자** | Releases 링크는 맞지만 릴리스 0개. Open VSX는 `https://open-vsx.org/` 자리표시자 |
| README 링크: Kiro 활용 | 부분 | `docs/PIPELINE_REPORT.md` 링크만 있음. `KIRO_WRITEUP.md`는 미완성 |
| `.vsix` 생성 가능 | 통과(재빌드 필요) | `package` 스크립트 = build + build:ext + `vsce package`. `engines.vscode ^1.90.0`, `main ./dist-ext/extension.js`, `.vscodeignore`에 dist·dist-ext·media 포함. `build:ext` 성공. 기존 vsix는 이미지 이전 버전 |
| 3분 미만 YouTube 영상 | 확인 불가(미제작) | `VIDEO_SCRIPT.md`만 있음. 핵심 장면(1:35 Quick Fix)은 지금 코드로 촬영 불가 |
| 공개 문구: 참고 게임 이름 | 통과 | README, docs/submission, index.html, src/panel, src/scene에서 "Buckshot", "Roulette", "Inscryption" 0건 |
| 공개 문구: AI 상표 노출 | 통과(주의) | 화면의 "GPT-5.6 Sol/Terra/Luna"는 재생 데이터(`src/samples/runs/demo.jsonl`, 사용자 데이터)에서 읽은 모델 이름. 하드코딩은 `src/scene/skins/clay/gallery.ts:16,19`("Claude Opus")뿐이고 gallery는 dist에 없음. 마스코트는 모델 문자열로 고름(`src/scene/skins/clay-image/mascots.ts:12-14`). 디자인 브리프(커밋 `1b2910a`)가 "Claude·GPT·Grok 마스코트"라서, 영상에서 브랜드 연상 표현은 피할 것 |
| 공개 문구: 남의 규칙 원문 | 주의 | dogfood 샘플이 ECC(MIT, 저장소에 포함) 에이전트 파일의 줄 원문을 증거로 보여준다(`"allowedTools": [`). 라이선스상 문제는 없지만 글에서는 집계로만 말할 것 |
| 한 줄 소개(정확한 영어) | 통과 | `README.md:3`, `DEVPOST.md` Tagline. 웹 데모 화면에는 없음 |
| AI 생성 미디어 공개 | **미흡** | 캐릭터·방 에셋 40개를 Higgsfield와 OpenAI image_gen으로 만들었는데(`docs/kiro-usage/main.md`), README Disclosure는 "demo video"만 언급 |

## 첫 3분 심사위원 경험 (스크린샷 근거)
- **0:00 — 기본 URL / `?sample=haunted-demo`** (`/tmp/judge-haunted-demo.png`, `/tmp/judge-default.png`)
  - 제목 줄은 "STILL KIROWEEN · 65% haunted [Demo]"뿐이다. 이게 무엇인지, 무엇을 눌러야 하는지 설명하는 한 줄이 없다.
  - 방은 이미 어둡고, 빨간 점선 4개가 벽 소품에서 캐릭터로 이어진다. 소품이 작아 "유령"으로 읽히지 않는다.
- **0:20 — 스크롤** (같은 스크린샷)
  - PIPELINE 카드 3장이 모두 Idle · 0/0이다. 의미 없는 공간이다.
  - GHOSTS 5줄은 경로와 "→ No agent", 단계 배지만 보여준다. 마지막 줄 `.kiro/agents/tester.json → Tester`가 **Cute**라서 가장 위험해야 할 사례가 가장 귀엽게 보인다.
- **0:40 — 캐릭터 호버·클릭** (`/tmp/judge-hover-char.png`, `/tmp/judge-click-char.png`)
  - 포인터 커서와 말풍선 "planner / Possessed by code-style.md", "tester / Possessed by code-style.md +1"이 잘 동작한다.
  - 다만 클릭해도 아래 상세 패널이 열리지 않는다.
- **1:00 — 유령 선택 → Exorcise** (`/tmp/judge-detail.png`, `/tmp/judge-exorcised.png`)
  - "toolsSettings/allowedTools are no longer read; edit permissions instead. Line 6"이 나온다. 문장은 정확하다.
  - 퇴마 diff는 파일 전체를 지우고 다시 쓰는 약 70줄이라, 무엇이 바뀌었는지 읽기 어렵다.
  - 패널이 화면 전체 폭으로 튀어나와 레이아웃이 깨져 보인다.
- **1:30 — Let it rot** (`/tmp/judge-rot-mid.png` 10초 = 83%, `/tmp/judge-rot-end.png` 21초 = 100%)
  - 마지막에 "The whole office is rotting"과 빨간 테두리가 나온다.
  - 하지만 시작부터 이미 65%라 극적인 변화가 작다. tester는 끝까지 Suspicious다.
- **2:00 — "This repository (dogfood)"** (`/tmp/judge-self-top.png`)
  - 아늑한 화면(0% haunted)에 유령 14개가 모두 Cute로 나온다. "0% haunted인데 유령 14개"라 헷갈린다.
  - product.md 상세를 열면 "Referenced path `file://` does not exist", "`.vsix` does not exist" 같은 **명백한 오탐**과 한국어 원문이 보인다. 신뢰가 크게 떨어진다.
  - PIPELINE 카드 15장이 이어진다.
- **2:30 — 녹화 재생**
  - UI로 찾을 방법이 없다. `?sample=still-kiroween&replay=demo`일 때만 모델 배지와 진행이 보이고(`/tmp/judge-replay-self.png`), 작업명이 한국어다.
- **좋은 점**
  - christmas-ready("All clear. Merry Christmas.", `/tmp/judge-christmas-ready.png`)는 아름답고 의도가 분명하다.
  - 380px 폭(`/tmp/judge-narrow.png`)에서 레이아웃이 무너지지 않는다. 사이드 패널로 쓸 때 적합하다.
  - 콘솔 에러는 없다.

## 가장 큰 감점 요인 TOP 5
1. **공개 상태가 11/28 골격이다 (제출 조건 위험)**
   - 문제: 82커밋이 push되지 않았다. 공개 README는 자리표시자이고 Pages는 구버전이며 Release `.vsix`가 없다. README 스크린샷은 gitignore 대상이다. DEVPOST와 KIRO_WRITEUP에 `[[...]]`가 남아 있고 `package.json`의 repository는 `<you>`다.
   - 근거: `git status -sb`, GitHub API `releases: []`, Pages 번들 해시 불일치, `.gitignore:6`, `package.json` repository.
   - 시간: 1.5–2시간. push와 CI 확인 30분, vsix 재빌드와 Release 20분, 스크린샷 추적과 자리표시자 채우기 60분.
   - 기대 효과: 1단계 "실행 가능한 앱" 탈락 위험이 사라진다. Presentation +2~3.
2. **확장 Quick Fix "Exorcise"가 연결되지 않았다**
   - 문제: 편집기 Quick Fix, 명령, 패널 버튼이 모두 아무 파일도 고치지 않는다. README, DEVPOST, 영상 클라이맥스(1:35)가 이 기능을 약속한다.
   - 근거: `src/extension/extension.ts:253,263,272`. 순수 함수 `codeActions.ts`와 스캐너의 `exorcise`는 이미 있다.
   - 시간: 45–90분. `exorcise(ghost, snapshot)` 결과를 `WorkspaceEdit`로 적용하고 테스트 1개를 추가한다.
   - 기대 효과: Must 항목 충족, 영상 핵심 장면 촬영 가능, 기능을 과장했다는 인상 제거. Technological +1, Presentation +1.
3. **dead-path 오탐 (도그푸딩 34/34건)**
   - 문제: 백틱 안의 코드 조각을 파일 경로로 판정한다. "화면은 거짓말하지 않는다"에 정면으로 어긋나고, 자기 저장소에서 찾았다는 유령이 부풀려진다.
   - 근거: `src/scanner/detect/deadPath.ts:81`, self-scan 결과(`console.log`, `@playwright/test`, `.vsix`, `c.t`, `9.N`, `file://`, `<spec>`).
   - 시간: 30–60분. 확장자 화이트리스트, 확장자 앞 이름이 없는 경우·`<…>`·`@…`·`://` 제외, 회귀 테스트를 넣고 `npm run self-scan`을 다시 돌린다.
   - 기대 효과: 도그푸딩 화면이 진짜 유령 9개로 정직해진다. 본 필드 조사를 신뢰할 수 있게 돌릴 수 있다. Impact +1, Technological +1.
4. **웹 데모가 핵심 이야기를 보여주지 않는다**
   - 문제: haunted-demo의 tester.json에 toolsSettings에만 있는 `npm publish` 금지가 없다. 그래서 scary legacy-agent가 화면에 한 번도 나오지 않는다. 시작이 65%라 "아늑함 → 공포" 곡선이 없다. 녹화 재생은 URL 파라미터로만 열린다. zero-match가 API Dev에 빙의하는 판정 버그도 있다.
   - 근거: `src/samples/haunted-demo.json`과 `scripts/make-demo-repo.sh:53` 비교, `src/panel/app.ts:103`, `src/panel/ui/demoControls.ts`, 화면의 "api-style.md → API Dev".
   - 시간: 45–75분. 샘플 데이터를 맞추고, 재생 버튼 또는 dogfood 선택 시 자동 재생을 넣고, 상단에 one-liner 한 줄, zero-match 빙의 수정.
   - 기대 효과: 심사위원이 30초 안에 "금지라고 적혀 있지만 허용된다"를 보게 된다. Design +1, Impact +0.5.
5. **이야기·숫자·공개 내용의 불일치**
   - 문제가 여러 가지다:
     - "정상 에이전트는 마지막 단계 전까지 보호"라는 주장(README:30, DEVPOST)이 코드에서는 폐기됐다.
     - 리포트의 "Commands denied 0"이 글의 deny 강조와 맞지 않는다.
     - "Human interventions 2"인데 루프 밖에서 바이브 코딩한 큰 작업(이미지 스킨, 공포 레이어, 배치)이 있다.
     - AI 생성 아트를 README에 공개하지 않았다.
     - 대본의 "시간 슬라이더"는 Won't 항목이다.
     - 재생 화면에 한국어 작업명이 나온다.
   - 근거: `src/scene/render.ts:63`, `docs/decisions-auto.md`, `docs/PIPELINE_REPORT.md`, `docs/kiro-usage/main.md`, `VIDEO_SCRIPT.md:13`.
   - 시간: 40–60분. 문서를 고치고, Disclosure에 2줄, "Spec-driven vs vibe" 구분을 숫자로 적고, `npm run report`를 다시 돌린다.
   - 기대 효과: Kiro 팀 심사위원이 가장 먼저 확인할 "통제" 주장이 반박되지 않는다. Presentation과 Innovation 점수를 지킨다.

부차 감점(시간이 남으면): 상세·데모 패널 폭 불일치, Let it rot이 첫 화면 아래에 있음, Idle 파이프라인 카드, 유령 목록에 증거 종류 표시 없음, 퇴마 diff가 파일 전체를 다시 씀, JS 640 kB 단일 청크.

## 하지 말아야 할 것 (마감 전 위험한 변경)
- **새 기능 추가 금지.** 시간 슬라이더, Open VSX 자동 게시, 새 유령 종류, 사운드, 방 추가는 하지 않는다. 동결 이후에는 위 TOP 5처럼 이미 약속한 것을 연결하고 정직하게 맞추는 작업만 한다.
- **아트 다시 생성 금지.** 이미지 에셋 40개를 새로 만들거나 스킨 구조를 갈아엎지 않는다. 지금 화풍이 가장 큰 자산이다.
- **보호 원칙을 코드로 되돌리지 않는다.** 되돌리면 공포 레이어와 테스트가 연쇄로 바뀐다. 문서를 현재 동작에 맞추는 쪽이 싸고 안전하다.
- **perf 테스트를 약하게 하거나 skip하지 않는다.** CI가 실패하면 다시 실행한다. push는 마감 직전이 아니라 **12/3 오전까지** 해서 재시도할 시간을 남긴다.
- **force push, 히스토리 재작성, `.kiro` 정리 금지.** ECC 파일은 도그푸딩의 진짜 유령이다. `.kiro/settings/cli.json` 같은 판정 입력을 바꾸면 리포트와 샘플 숫자가 어긋난다.
- **dead-path를 고치기 전에 필드 조사를 돌리거나 숫자를 인용하지 않는다.** 추정치로 `[[...]]`를 채우지 않는다(DEVPOST 사용법 규칙).
- **`src/contracts.ts`와 `package.json`은 사람만 바꾼다.** repository URL 한 줄만 고친다.
- **영상에서 마스코트를 특정 AI 브랜드와 연결하는 말이나 자막을 쓰지 않는다.** 저작권 음악도 쓰지 않는다.
