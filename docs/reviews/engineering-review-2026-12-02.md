# 엔지니어링 리뷰 (출시 전) — 2026-12-02

검토 기준: `.kiro/steering/{tech,structure,coding-style,security,product}.md`. 검토 시점 HEAD `556b222`, 작업 트리 깨끗함, 모든 러너 `done`.

## 요약

- **보안은 출시 가능 수준이다.** 웹뷰 CSP는 nonce 기반 `script-src`, `default-src 'none'`, `connect-src 'none'`이고 `unsafe-eval`이 없다. `localResourceRoots`는 `dist/` 하나다. 웹뷰→호스트 메시지는 `parsePanelMessage`가 전부 검사한다. 패널의 `innerHTML` 보간은 사용자 유래 문자열을 모두 `escapeHtml`로 감싼다. 네트워크 호출과 비밀 값은 없다.
- **제품 약속과 실제 동작이 어긋난 곳이 있다.** (1) 확장의 Exorcise(Quick Fix·패널 버튼)가 연결되지 않았다. (2) dead-path 판정이 코드 조각(`console.log`, `c.t`, `.vsix`)을 경로로 잡아 이 저장소 자체 스캔에서 증거 34개를 만든다. (3) 웹 데모의 녹화 재생과 `?select=`가 실제 데이터에서 아무것도 보여주지 않는다. (4) 패널이 다시 열리면 러너 상태(모델 배지)가 사라진다. 모두 product.md 원칙 1 "화면은 거짓말하지 않는다"나 Must 범위에 걸린다.
- 결정성 규칙, vscode import 경계, 테스트 무결성은 지켜지고 있다.

## 검증 결과 (직접 실행)

| 명령 | 결과 |
|---|---|
| `npm run verify` (typecheck + test + build + build:ext) | 통과. Test Files 67, Tests 333 전부 통과 |
| `npm run e2e` (Playwright) | 1 passed (6.8s). 테스트는 `e2e/panel.spec.ts` 1개뿐 |
| `npm run build:ext` | `dist-ext/extension.js` 377,381 B (yaml·picomatch 포함, sourcemap 별도) |
| `du -sh dist/assets` | 2.6 MB, 파일 42개. JS `index-*.js` 640.22 kB (gzip 191.17 kB), CSS 6.94 kB, PNG/JPG 약 2.0 MB |
| Vite 경고 | "Some chunks are larger than 500 kB". JS의 약 374 kB는 `src/samples/still-kiroween.json`(자체 스캔 스냅샷) |
| 자체 스캔 (`vite-node scripts/self-scan-summary.ts`) | 에이전트 15, 유령 14, dead-path 증거 34줄 (아래 F2) |
| 장면 배치 (`computeLayout`, 자체 스캔 샘플) | `hiddenAgents 9`, `hiddenGhosts 6` |
| `parseDemoUrlParams('?select=.kiro%2Fsteering%2Fcode-style.md&seconds=0')` | `{"seconds":0}` — select가 버려짐 |
| `.vsix` | `still-kiroween-0.1.0.vsix` 12/2 13:53 생성, 현재 dist와 해시 다름(이미지 스킨 이전 빌드) |

Vite 500 kB 경고는 웹뷰에서는 문제 없다(로컬 디스크 로드). GitHub Pages에서도 gzip 191 kB + 이미지 2 MB라 첫 화면에 큰 지장은 없다. 코드 분할은 하지 않는다(아래 "고치지 말 것").

### 테스트 무결성
- `tests/**`, `e2e/**`에서 `.skip`, `.only`, `it.todo`, `@ts-ignore`, `@ts-expect-error`, `as any`, `expect(true)` 검색: 0건. 유일한 일치는 `tests/harness/check-integrity.test.ts:48`의 픽스처 문자열(무결성 검사기 자체를 시험하는 입력)이다.
- 파일별 `it/test` 수 대비 `expect/fc.assert` 수가 모자란 파일: 0개.
- fast-check 속성 테스트: `tests/scanner/properties.test.ts`(5개), `tests/scene/field.test.ts`(3), `tests/scene/layout.test.ts`(1), `tests/panel/state.test.ts`(2), `tests/extension/diagnostics.test.ts`(1). `numRuns` 지정 없음 → 기본 100회.

### 결정성·경계
- `src/scanner`, `src/scene`, `src/panel`의 `Date.now`/`Math.random`/`performance.now`: 0건.
- `new Date`: `src/scanner/dates.ts:11-12`(문자열 파싱, 순수), `src/panel/derive.ts:57`(날짜 더하기, 순수), `src/scanner/dates.ts:21` `today()` — 시계를 읽지만 테스트에서만 import된다(F13).
- `vscode` import: `src/extension/**` 밖에서는 `tests/extension/panelProvider.test.ts`의 `import type`뿐(런타임 영향 없음).

## 발견 사항

| # | 등급 | 위치 | 문제 (검증 방법) | 고치는 법 |
|---|---|---|---|---|
| F1 | HIGH | `src/extension/extension.ts:253`, `:272` | 확장의 퇴마가 연결되지 않았다. `getExorcism`은 항상 `null`이라 Quick Fix가 나오지 않고, 패널 `exorcise`는 항상 `false`, `stillKiroween.exorcise` 명령은 "no automatic exorcism yet"만 띄운다. 그런데 패널(`src/panel/app.ts:262`)은 호스트 결과와 무관하게 유령을 목록·장면에서 지운다 → 파일은 그대로인데 화면에선 사라진다(다음 재스캔 때 부활). product.md Must "Quick Fix로 실제 파일 편집" 미충족, 원칙 1 위반. (코드 읽기) | `src/extension/engine.ts`에 `exorcise`를 노출하고 `getExorcism = (g) => engine.exorcise(g, currentSnapshot)`. 패널 `exorcise`는 `openTextDocument` 후 `createWorkspaceEdit`→`workspace.applyEdit`, edits가 없으면 `stillKiroween.showDiff`; 적용했을 때만 `true`. `applyLineEdits`는 열린 문서만 편집하므로(`vscodeAdapters.ts:64`) 먼저 문서를 연다 |
| F2 | HIGH | `src/scanner/detect/deadPath.ts:70-81` | dead-path 후보 조건이 "`/` 포함 또는 `.확장자`로 끝남"이라 백틱 코드 조각을 경로로 본다. 자체 스캔에서 `console.log`, `c.t`, `.vsix`, `engines.vscode`, `permissions.rules`, `@types/vscode`, `<spec>` 자리표시자, gitignore된 `dist/` 등 34줄이 증거가 된다(스크립트 실행으로 확인). 사용자 저장소에서도 같은 오탐 진단이 뜬다. 원칙 1 "증거 없는 규칙은 유령이 아니다" 위반이며 심사위원이 보는 dogfood 샘플에 그대로 나온다 | 후보를 좁힌다: `<`·`>`·`@` 포함 제외, `/` 없는 토큰은 제외(링크·`#[[file:]]`·Unresolved 형식은 유지), 마지막 조각 확장자를 허용 목록(md, json, ts, js, mjs, sh, yml, yaml, hook, txt, toml)으로 제한, `.`으로 시작하는 단일 토큰 제외. 오탐 회귀 테스트 추가 후 `npm run self-scan` |
| F3 | HIGH | `src/extension/panelProvider.ts:231`, `extension.ts:247-249` | 웹뷰 `ready`에 스캔만 보내고 러너 상태는 보내지 않는다. `activate`의 첫 `updateRuns()`는 웹뷰가 생기기 전이라 버려진다(`post`가 `currentWebview === null`이면 반환). 사이드바를 숨겼다 열면(웹뷰 재생성) 모델 배지·working 포즈가 다음 runs 파일 변경까지 사라진다. (코드 읽기, 실제 IDE 미확인) | `PanelProviderOptions`에 `getRuns`를 추가하고 `ready`에서 `sendScan` 다음 `sendRuns(getRuns())`. 테스트 1개 |
| F4 | HIGH | `src/panel/urlParams.ts:9`, `src/scene/layout.ts:92`, `docs/AUTONOMY.md:273` | 녹화 재생이 사실상 보이지 않는다. 녹화(`demo.jsonl`) 에이전트는 scanner-dev·scene-dev·panel-dev·extension-dev·design-dev인데, 문서의 녹화 URL `?sample=haunted-demo&...&replay=demo`의 샘플 에이전트는 api-dev·planner·tester라 하나도 맞지 않는다. `still-kiroween` 샘플로 바꿔도 장면은 알파벳 앞 6명(architect…extension-dev)만 그려서 scanner-dev·scene-dev·panel-dev가 숨는다. 또 ghost id는 경로(`.kiro/steering/…`)인데 `SAFE_IDENTIFIER`가 `.`·`/`를 막아 `?select=`가 실제 유령을 고를 수 없다(실행 확인). 재생 버튼도 UI에 없다 | (a) `app.ts` `createSceneState`에서 run이 있는 에이전트 → 빙의된 에이전트 → 나머지 순으로 정렬해 넘긴다(장면 코드 수정 불필요). (b) select 정규식을 `^[A-Za-z0-9._/-]+$` + `..` 금지로. (c) 녹화 URL을 `?sample=still-kiroween&replay=demo`로 문서화하거나 demo 컨트롤에 Replay 버튼 |
| F5 | MEDIUM | `src/scene/layout.ts:98-99` | `hiddenAgents`·`hiddenGhosts`를 계산하지만 어디서도 그리지 않는다(grep 0건). 자체 스캔 샘플은 에이전트 9명, 유령 6개가 장면에서 말없이 빠진다. 목록에는 다 나온다 | 장면 오른쪽 아래에 "+9 agents · +6 rules" 작은 칩을 그리거나, 패널 헤더에 "Scene shows 6 of 15 agents" 텍스트 |
| F6 | MEDIUM | `package.json:48`, `still-kiroween-0.1.0.vsix` | `repository.url`이 `https://github.com/<you>/still-kiroween` 자리표시자다. `.vsix`는 이미지 스킨 이전(13:53) 빌드다 | 사람: URL 수정 후 `npm run package`로 다시 만들고 Kiro IDE에 설치해 패널 이미지·CSP를 실제 확인 |
| F7 | MEDIUM | `src/extension/gitDates.ts:21`, `workspaceSnapshot.ts:50` | `.kiro` 파일마다 `execFileSync('git log -1')`를 확장 호스트 스레드에서 돈다. 이 저장소 94개 파일 기준 약 14 ms × 94 ≈ 1.3초 동기 블록(첫 스캔, 이후 캐시). 인자는 `--` 뒤라 명령 주입은 없다 | 출시 후: `git log --format=%cs --name-only -- .kiro` 한 번 호출로 맵을 만든다. 마감 전에는 그대로 둬도 된다 |
| F8 | MEDIUM | `src/scene/overlay.ts:140-147` | 호버 말풍선이 파일 이름 길이를 자르지 않는다. 폭이 480을 넘으면 `left`가 음수가 되어 양쪽이 잘린다(코드 읽기) | `measureText`로 `SCENE_WIDTH - 16`을 넘으면 말줄임(`…`)으로 자른다 |
| F9 | LOW | `src/scanner/exorcise.ts:121` | legacy-agent 퇴마가 `JSON.stringify(upgraded)`로 파일 전체를 한 줄 JSON으로 바꾼다. 편집은 정확하지만 사람이 읽기 어렵다 | `JSON.stringify(upgraded, null, 2)` (diff 테스트 기대값 갱신 필요 여부 확인) |
| F10 | LOW | `src/extension/extension.ts:35` | `workspaceUri`가 `vscodeAdapters.ts:50`과 중복되고 `..` 검사가 없다. 입력이 `findFiles` 결과라 지금은 경로 탈출 경로가 없다(검증: `openRule`은 스캔 결과의 ghostId만 조회) | `vscodeAdapters.ts`의 안전한 버전을 export해 재사용 |
| F11 | LOW | `src/extension/panelProvider.ts:75`, `src/panel/ui/layout.ts:21` | `style-src 'unsafe-inline'`은 canvas의 `style=` 속성 하나 때문이다. 스크립트 주입이 막혀 있어 위험은 낮다 | 출시 후: CSS 클래스로 옮기고 `'unsafe-inline'` 제거 |
| F12 | LOW | `src/extension/extension.ts:185`, `:192` | `deniedEventCount`가 runs 변경마다 `events.jsonl`(현재 45 KB)을 동기로 전부 읽는다 | 출시 후: mtime 캐시 |
| F13 | LOW | `src/scanner/dates.ts:20-26` | 스캐너 폴더에 시계를 읽는 `today()`가 남아 있다. 계산 경로에서는 안 쓰인다(테스트만 import) | 삭제하거나 `src/extension`으로 이동(테스트 동반 수정) |
| F14 | LOW | `src/samples/still-kiroween.json` | 374 kB 중 대부분이 스캐너가 읽지 않는 `.kiro/skills/**` 본문이다(82개 내용 중 상위 5개가 skills). JS 번들 크기의 약 58% | 출시 후: 스냅샷 스크립트가 steering·hooks·agents·settings만 담게 한다. 판정 결과는 바뀌지 않는다 |
| F15 | LOW | 코드 크기 | 400줄 초과 파일: `src/panel/app.ts`(422). 50줄 초과 함수: `mountPanel` `app.ts:43`(353줄 클로저), `activate` `extension.ts:148`(185), `createScene` `scene/index.ts:66`(146), `renderFrame` `scene/render.ts:52`(55). 중복: `daysBetween`(`scanner/dates.ts:10`, `extension/hover.ts:3`, `panel/fakes.ts:134`), `RUN_STATES`(`runsWatcher.ts:6`, `hostBridge.ts:32`, `ui/pipeline.ts:5`), `workspaceUri`(F10) | 마감 후 리팩터링. 지금은 손대지 않는다 |

확인했지만 문제 없음: 웹뷰 메시지 검증(`panelProvider.ts:111-127`, ghostId 길이 256·제어문자 거부), 호스트→패널 검증(`hostBridge.ts` 전 필드 형식 검사), runs JSON 손상 처리(`runsWatcher.ts:76-83` try/catch + 형태 검사, 파일 단위로 건너뜀), Quick Fix 편집 경로(`vscodeAdapters.ts:41-53` 절대경로·`\`·`..`·빈 조각 거부), 패널 escape(`ui/*.ts`의 모든 사용자 유래 값이 `escapeHtml`, 나머지 보간은 검증된 enum과 숫자), `errorMessage`(`app.ts:189`)는 상수 문자열만, URL 파라미터(`sample`·`replay` 허용 목록, `seconds` 0~120 정수, 중복 키 거부), 0 에이전트("No agents found."), 0 유령("All clear. Merry Christmas."), 감소 모션(`motion.ts`·`glitch.ts`·`field.ts`가 `reducedMotion`이면 정지), 패널 숨김(`scene/index.ts:120-140` `document.hidden`이면 rAF 취소, 30fps 상한), 이미지 실패(`clay-image/library.ts`가 `naturalWidth > 0`일 때만 반환 → 코드 스킨으로 대체), git 실행은 `execFileSync` 인자 배열 + `--`, 신뢰되지 않은 워크스페이스에서는 `capabilities` 미선언이라 기본 비활성.

미확인: 실제 Kiro IDE 웹뷰에서 이미지 URL(`import.meta.url` 기준)이 CSP를 통과하는지, 사이드바 재표시 시 F3 증상(코드상 확실하나 IDE에서 재현 안 함).

## 마감 전에 고칠 것 TOP 5

기능 동결(12/2 07:00) 이후라 모두 "버그 수정"으로 분류되는 것만 골랐다.

1. **F1 확장 퇴마 연결** — 1.5시간. Quick Fix와 패널 버튼이 실제로 파일을 고치게 하고, 실패하면 패널에서 유령을 지우지 않는다. 데모 영상의 핵심 장면이다.
2. **F2 dead-path 오탐 축소 + 자체 스캔 재생성** — 1시간. 후보 조건을 좁히고 오탐 회귀 테스트를 추가한 뒤 `npm run self-scan`. haunted-demo의 진짜 dead-path 1건은 유지되는지 확인.
3. **F3 ready 때 runs 전송** — 15분. `getRuns` 옵션 + 테스트 1개.
4. **F4 재생·선택 URL 고치기** — 45분. 장면에 넘기는 에이전트를 "run 있음 → 빙의됨 → 나머지" 순으로 정렬, select 정규식 완화, 녹화 URL을 `?sample=still-kiroween&replay=demo`로 문서 수정.
5. **F6 패키지 정리(사람)** — 20분. `repository.url` 수정, `npm run package`로 `.vsix` 재생성, Kiro IDE에 설치해 패널·Quick Fix·상태 표시줄 수동 확인.

여유가 있으면 F5(숨김 수 칩, 30분)와 F8(말풍선 말줄임, 20분).

## 고치지 말 것 (위험 대비 이득이 낮음)

- **Vite 500 kB 경고 / 코드 분할**: 웹뷰는 로컬 로드, Pages도 gzip 191 kB. 동적 import는 웹뷰 CSP·asset 경로 재작성(`rewriteAssetReferences`)과 얽혀 깨질 위험이 더 크다.
- **`mountPanel`·`activate`·`createScene` 분해, 중복 상수 정리(F15)**: 동작 변화 없이 회귀 위험만 있다. 제출 후에.
- **`style-src 'unsafe-inline'` 제거(F11), git 호출 비동기화(F7), events.jsonl 캐시(F12)**: 보안·성능 이득이 작고 IDE 실기 재검증이 필요하다.
- **자체 스캔 스냅샷 축소(F14)**: 스냅샷 스크립트(spec A 소유)를 건드려야 하고 "조작 금지" 샘플이라 설명 부담이 생긴다. 판정 결과는 같지만 마감 후로.
- **e2e 확대**: 1개뿐이지만 새 시나리오를 지금 추가하면 CI 불안정 위험이 있다. F1~F4 수정에는 단위 테스트를 붙인다.
