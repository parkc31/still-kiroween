# 제품 감사 — 처음 아이디어 대비 구현 (2026-12-02 22:50 KST, main `556b222`)

기준: `.kiro/steering/product.md`, `tech.md`, `.kiro/specs/*/requirements.md`·`tasks.md`, `docs/decisions-auto.md`.
2026-12-02 사람 결정("rot 점이 겹치는 캐릭터는 누구든 오염")은 승인된 제품 변경으로 보고 위반으로 세지 않았다. 대신 옛 규칙을 주장하는 문서는 불일치로 적었다.

## 실행한 검증
| 명령 | 결과 |
|---|---|
| `npx vitest run` | 67 파일, 333 테스트 통과 |
| `npx playwright test` | 1/1 통과 (haunted-demo 로드 → Let it rot → 퇴마) |
| `npm run self-scan` | 실행됨. 유령 14개, dead-path 증거 약 34줄. `src/samples/still-kiroween.json`이 바뀌어(+179줄) `git checkout --`으로 되돌림 |
| 스캐너 직접 실행 (`/tmp` 스크립트, vite-node) | haunted-demo와 still-kiroween 샘플 스캔, 번짐, 퇴마 결과 확인. `tester.json`에 `npm publish.*` 추가, `cli.json` 상속 끔, 에이전트 0개 변형도 확인 |
| `git status -sb`, `git log origin/main` | 로컬 main이 origin보다 **82커밋 앞**. origin/main은 2026-11-28 골격(`src/` 파일 6개). 실제 엔진 통합 커밋 `9d23d3d`는 origin에 없음 |
| `curl` 웹 데모 URL | 200. 하지만 Pages는 origin/main에서 빌드되므로 11/28 골격이 배포된 상태 |

## 요약
- 엔진(판정 5종, 번짐 공식, 빙의 (1)~(4), 퇴마 diff)과 장면, 웹 데모 기능은 대부분 product.md대로 구현됐고 테스트도 있다. 번짐 공식은 코드와 문서가 정확히 같다.
- **확장의 Quick Fix "Exorcise"가 연결돼 있지 않다.** 편집기 Quick Fix, 명령, 패널 퇴마 모두 아무 파일도 고치지 않는다. Must 항목이 빠진 것이고, 영상 1:35 장면을 찍을 수 없다.
- **웹 데모 haunted-demo 샘플에 핵심 이야기가 없다.** `tester.json`의 toolsSettings에 `npm publish` 금지가 없어서 legacy-agent가 scary 대신 suspicious로 나온다. 수정일도 스캔 날짜와 같아 방치 0일, cute 단계다.
- **도그푸딩 샘플이 거짓 유령을 보여준다.** `c.t`, `console.log`, `.skip`, `@types/vscode` 같은 것을 "없는 경로"로 잡는다. 원칙 1("화면은 거짓말하지 않는다")에 어긋난다.
- **zero-match(wandering) 유령이 에이전트에 빙의한다.** product.md 빙의 (5)와 계약 주석(`src/contracts.ts:60`, "wandering이면 []")을 어긴다.
- 공개 상태: GitHub와 Pages가 11/28 골격이다. README 스크린샷은 gitignore 대상이라 GitHub에서 깨지고, `.vsix`도 이미지 스킨 이전 빌드(12/2 13:53)다.

## 번짐 공식 대조 (`src/scanner/haunting.ts`)
| product.md | 코드 | 일치 |
|---|---|---|
| GRACE_DAYS = 7 | `:4` | 예 |
| 속도 possessing 0.022 / zombie 0.017 / wandering 0 | `:6-10` | 예 |
| `spread = days<=7 ? 0 : min(1,(days−7)×speed)` | `:33-40` (소수 4자리 반올림 추가) | 예 |
| wandering: `days<=7 ? cute : suspicious`, 나머지는 0→cute, <0.3→suspicious, 그 외 scary | `:42-50` | 예 |
| 최대 단계 cap | `:52-54` | 예 |
| final = spread 1 | `:29` (`spread >= 1`) | 예 |
| "possessing은 52일에 마지막 단계" | 52일이면 45×0.022=0.99. 실제 final은 53일 | 문서가 1일 틀림 ("대략" 표기) |
테스트: `tests/scanner/haunting.test.ts`(6개), 속성 테스트 P2·P3 `tests/scanner/properties.test.ts:31,47`.

## haunted-demo 샘플 판정 결과 (실측)
| 규칙 | 기대 (product.md) | 실제 | 판정 |
|---|---|---|---|
| code-style.md | dead-path → api-dev | dead-path, possessing scary, → api-dev, planner, tester (always 상속), 32일, spread 0.55 | 충족 (상속 규칙 (3)대로) |
| security-review.kiro.hook | legacy-hook | legacy-hook, zombie scary, 빙의 없음, 45일 | 충족 |
| tester.json | legacy-agent, toolsSettings에만 `npm publish` → **scary**, → tester | legacy-agent **(b) suspicious**, since 2026-12-02 → 방치 0일, cute | **미충족**. `src/samples/haunted-demo.json:29`에 `git push.*`만 있음, `:43` 날짜. `scripts/make-demo-repo.sh:53`에는 `npm publish.*`가 있음. 실제 Kiro CLI가 다시 쓴 파일로 샘플을 만든 것으로 보임 |
| api-style.md | zero-match (wandering = 빙의 없음) | zero-match, → **api-dev** | **부분** (빙의 (5) 위반) |
| lint-on-save.json | broken-hook | broken-hook, 빙의 없음 | 충족 |
- 엔진 자체는 맞다. 같은 샘플에 `npm publish.*`를 넣으면 `zombie scary`와 메시지 "toolsSettings denies `npm publish.*`, but Kiro only reads permissions — this command is allowed."가 나온다. 퇴마 diff는 `permissions.rules`에 `npm publish*` deny를 추가하고 allowedTools·toolsSettings 블록을 지운다.
- 그런데 테스트 `tests/panel/samples.integration.test.ts:23-29`는 잘못된 기대값(`suspicious`)을 고정해 둔다(decisions-auto haunted-panel 8). `possesses: ['api-dev']`(`:45-50`)도 마찬가지다.
- 샘플의 `.kiro/steering/design.md` 수정일 2026-12-20(`:50`)은 스캔 날짜보다 미래다. 건강한 규칙이라 화면 영향은 없다.

## Must 항목 표
| 항목 | 상태 | 구현 파일 | 검증 테스트 또는 명령 | 비고 |
|---|---|---|---|---|
| 확장: 사이드 패널 | 충족 | `src/extension/panelProvider.ts` | `tests/extension/panelProvider.test.ts` | CSP와 nonce 있음. 퇴마 메시지는 아래 Quick Fix 항목 참고 |
| 확장: 진단 | 충족 | `src/extension/diagnostics.ts` | `tests/extension/diagnostics.test.ts`, `integration.test.ts` | 유령당 첫 증거 1개만 표시 (dead-path가 여러 줄이어도 밑줄 1개) |
| 확장: 호버 근거 | 충족 | `src/extension/hover.ts` | `tests/extension/hover.test.ts` | |
| 확장: Quick Fix "Exorcise" | **미충족** | `src/extension/codeActions.ts`(순수 계산만) | `tests/extension/codeActions.test.ts`(계산만 검사) | `extension.ts:253` `getExorcism = async () => null` → Quick Fix 0개. `:263` 명령은 "no automatic exorcism yet"만 띄움. `:272` 패널 퇴마 `async () => false` |
| 확장: 상태 표시줄 | 부분 | `src/extension/statusBar.ts` | `tests/extension/statusBar.test.ts` | `vscodeAdapters.ts:176-180`이 hauntings를 넘기지 않아 마지막 단계 경고 배경이 켜지지 않음 |
| 확장: 러너 상태 감시 | 충족 | `src/extension/runsWatcher.ts`, `extension.ts:322` | `tests/extension/runsWatcher.test.ts` | |
| 장면: 캐릭터 | 충족 | `src/scene/actors.ts`, `actorLayer.ts` | `tests/scene/actors.test.ts`, `actorLayer.test.ts` | 6명 초과 시 "+N"은 계산만 하고(`layout.ts:98`) 그리지 않음 |
| 장면: 번짐 | 충족 | `src/scene/field.ts`, `render.ts` | `tests/scene/field.test.ts` | 보호 영역은 `render.ts:63`에서 비움 (승인된 변경) |
| 장면: 실루엣 | 충족 | `src/scene/silhouette.ts` | `tests/scene/silhouette.test.ts` | |
| 장면: 마지막 단계 | 충족 | `src/scene/glitch.ts`, `src/panel/ui/pipeline.ts:30` | `tests/scene/glitch.test.ts` | "Not directly affected" 표시 있음 |
| 장면: 퇴마 연출 | 충족 (웹만) | `src/scene/exorcismFx.ts` | `tests/scene/exorcismFx.test.ts`, e2e | 확장에서는 퇴마가 일어나지 않아 볼 수 없음 |
| 판정 5종 | 부분 | `src/scanner/detect/*.ts` | `tests/scanner/*.test.ts`, P1~P5 | 엔진은 맞음. dead-path 오탐 많음 (`deadPath.ts:70-82`) |
| 빙의 | 부분 | `src/scanner/possession.ts` | `tests/scanner/possession.test.ts` | (1)~(4)와 cli.json 상속 끔은 충족(실측). (5) 위반(`:50`). 패널의 "assumes default steering inheritance" 표시가 코드에 **없음**. `ScanResult`에 그 정보를 담을 필드도 없음 |
| 웹 데모: 샘플 3개 | 부분 | `src/samples/index.ts:45-49` | `tests/panel/webDemo.test.ts:48` | 3개 있음. haunted-demo는 legacy-agent scary 없음, still-kiroween은 오탐 |
| 웹 데모: 녹화 실행 재생 | 충족 | `src/panel/webDemo.ts:100`, `src/samples/runs/demo.jsonl`(184줄) | `tests/panel/webDemo.test.ts` | |
| 웹 데모: Let it rot 0→마지막 단계 20초 | 충족 | `webDemo.ts:4` `ROT_DURATION_MS = 20_000`, `:48` | `webDemo.test.ts`, e2e | `?seconds=`로 바꿀 수 있음 |
| 웹 데모: 세션 퇴마 + diff 복사 | 충족 | `src/panel/app.ts:254-262,342-363`, `ui/detail.ts:60-65` | `tests/panel/detail.test.ts`, e2e | clipboard와 textarea 대체, Undo 있음 |
| `.vsix` 패키징 | 부분 | `npm run package` | tasks D-8 | 파일은 있지만 12/2 13:53 빌드(이미지 스킨 이전). GitHub Release 없음 |
| 파이프라인 리포트 | 충족 | `scripts/pipeline-report.mjs`, `docs/PIPELINE_REPORT.md` | `npm run report` | 테스트 수와 크레딧 칸이 "-" |
| (제출 조건) 웹 데모 URL | **미충족 (공개 상태)** | GitHub Pages | `git log origin/main` | 배포본이 11/28 골격. push는 사람이 해야 함 |

## 요구사항 커버리지 (spec별, 수용 기준 단위)
| spec | 충족/전체 | 부분·미충족 |
|---|---|---|
| ghost-scanner | 32/36 | R3.1 dead-path 오탐(부분). R4.3 빙의 (5)(부분). R6.1 broken-hook diff가 JSON 줄을 지워 깨진 JSON이 되고 dead-path diff에는 "새 경로" 주석이 없음(부분). R8.1 `power/plugin.json:18` repository `<owner>`(부분) |
| haunted-room | 22/23 | R2.1 "+N" 미표시(부분). R3.4는 `computeField`가 지키지만 렌더가 보호 영역을 비움 (승인된 변경으로 충족 처리) |
| haunted-panel | 13/14 | R4.4 README 스크린샷이 GitHub에서 깨짐(`.gitignore:6`), Open VSX 자리 표시(부분). 그 밖에 product.md 상속 안내 문구 없음 (요구사항에는 없음) |
| kiro-extension | 9/15 | R2.3 Quick Fix(미충족). R3.2 exorcise → exorcised(미충족). R5.1 `stillKiroween.exorcise` 껍데기(부분). R2.5 경고 배경(부분). R1.2 `.gitignore` 대상 파일을 빼지 않고(`extension.ts:25`는 `.gitignore` 파일 자체만 제외) 날짜가 UTC(`:27-28`)(부분). R4.3 "포커스"가 아니라 활성 편집기 변경으로 갱신(부분) |
| clay-skin | 16/18 | R4.2 갤러리 스크린샷 선택 작업 8 미완(부분). R5.6 디자인 평가 5회 모두 통과선 미달(craft 3, `BLOCKED.md`)(부분). 시각 품질은 테스트 기반으로만 판정함 |
| **합계** | **92/106** | |

## 원칙 위반 의심 (파일:줄)
1. **원칙 1 화면은 거짓말하지 않는다**
   - `src/scanner/detect/deadPath.ts:70-82`: `.확장자` 모양이면 무엇이든 경로로 본다. 그래서 `c.t`, `console.log`, `permissions.rules`, `.skip`, `9.N`, `@types/vscode`, `dist/`(빌드 산출물), `<spec>` 자리 표시를 모두 dead-path로 잡는다. 도그푸딩 샘플 유령 14개 중 steering 5개가 대부분 오탐이다.
   - `src/scanner/possession.ts:50`: 규칙 종류와 상관없이 resources 일치를 빙의로 본다. 그래서 wandering이 빙의한다. 장면은 빙의 실을 긋고(`src/scene/render.ts:273-290`) 배지를 깨지게 한다(`actorLayer.ts:152`).
   - `src/samples/haunted-demo.json:29,43`: product.md 샘플 정의와 다른 데이터(위 표 참고).
2. **원칙 2 공포는 경보다**: 승인된 변경 때문에 빙의되지 않은 캐릭터도 rot이 닿으면 공포 포즈가 된다(`render.ts:63`, `actorLayer.ts:78`). 위반으로 세지 않았다. 다만 product.md 원칙 1과 번짐 절이 아직 옛 규칙이라 문서끼리 충돌한다.
3. **원칙 3 결정적이다**: 계산 경로에는 위반이 없다(`src/scanner`, `src/scene`의 skins 밖에 `Date.now`·`Math.random` 0건).
   - `src/scanner/dates.ts:20-26`의 `today()`가 `new Date()`를 쓴다. 호출하는 곳이 없는 죽은 코드라 지우는 게 안전하다.
   - `src/extension/extension.ts:27-28`의 오늘 날짜가 UTC 기준이라 KST 00~09시에는 하루 늦다.
4. **원칙 4 서버·AI 호출 없음**: `src`에 `fetch`·`XMLHttpRequest`·`WebSocket`이 없다. 충족.
5. **tech.md "이미지 파일 없이 코드로 그린다"**(`tech.md:13`): `src/scene/skins/clay-image/assets`(PNG·JPEG 2.0MB, 생성형 이미지)와 어긋난다. 사람 지시로 바꾼 것(decisions-auto)이라 위반이 아니라 문서 갱신 대상이다. 마스코트에 타사 로고 형태는 없다(직접 확인).

## 문서와 실제 동작 불일치 목록
1. `README.md:7` "lets you exorcise supported findings with a Quick Fix" → 확장 Quick Fix가 연결돼 있지 않다(`extension.ts:253`).
2. `README.md:31` "Until a final-stage haunting, agents without a direct possession remain visibly unaffected." → 옛 규칙이다. 지금은 rot이 닿는 캐릭터가 모두 오염된다.
3. `README.md:37-41` 스크린샷 4장 → `.gitignore:6` `e2e/screenshots/*.png` 때문에 GitHub에서 깨진다.
4. `README.md:15` "Choose haunted-demo to see all five evidence types" → 5종은 보이지만 legacy-agent는 "금지인데 허용"(scary)이 아니라 suspicious다.
5. `docs/submission/DEVPOST.md:34` "Healthy agents stay protected until the very last stage" → 옛 규칙.
6. `docs/submission/DEVPOST.md:66` "the screen never blames a healthy agent. Only the final stage breaks everything." → 옛 규칙.
7. `docs/submission/DEVPOST.md:35` "A Quick Fix edits the file" → 확장에서 동작하지 않는다.
8. `docs/submission/DEVPOST.md:29` "old toolsSettings say a command is denied while the rules Kiro actually reads allow it" → 엔진은 맞지만 웹 데모 샘플로는 보여줄 수 없다.
9. `docs/submission/VIDEO_SCRIPT.md:13` "시간 슬라이더로 방치 재생" → 타임머신 슬라이더는 Won't 항목이다. 실제 기능은 Let it rot 버튼. 같은 줄의 "never from a healthy agent"도 옛 규칙.
10. `docs/submission/VIDEO_SCRIPT.md:14` "퇴마: Quick Fix → 금지 규칙이 permissions로 옮겨지고" → 지금 빌드로는 촬영할 수 없다.
11. `docs/blog/DRAFT_EN.md:32` "Healthy agents stay safe until the last stage." → 옛 규칙.
12. `docs/blog/DRAFT_EN.md:23` "skipped by CLI V3" 와 `:31` "a zombie agent is one Kiro never runs" → tech.md 실측(첫 로드 때 자동 변환, 예전 블록은 남지만 읽히지 않음)과 반대다.
13. `.kiro/steering/product.md` 원칙 1 "정상 에이전트는 마지막 단계 전까지 오염되지 않는다"와 번짐 절 "정상 에이전트는 spread < 1이면 절대 오염되지 않는다" → 12/2 결정과 충돌. `.kiro/steering/design.md:50` "보호: spread < 1이면 모든 캐릭터 사각형은 오염 제외", `.kiro/specs/haunted-room/requirements.md:23`, `design.md:27,30`도 같다.
14. `.kiro/steering/product.md` 빙의 절 "이 파일이 없을 때만 패널에 'assumes default steering inheritance'를 작게 표시" → 구현이 없다.
15. `.kiro/steering/product.md` 빙의 (5) "wandering은 아무에게도 빙의하지 않는다"와 `src/contracts.ts:60` → 실제로는 api-style이 api-dev에 빙의한다.
16. `.kiro/steering/product.md` 번짐 "possessing은 방치 52일에 마지막 단계" → 실제로는 53일.
17. `.kiro/steering/tech.md:13`, `.kiro/specs/clay-skin/requirements.md` 소개 "이미지 파일 없이 Canvas 2D 코드로만" → 이미지 스킨(`src/scene/skins/clay-image/`)을 쓴다.
18. `README.md:88` Disclosure가 "AI-generated media in the demo video"만 언급한다 → 앱 안의 생성형 이미지 에셋(마스코트, 배경)은 밝히지 않았다.
19. `package.json:48` repository `https://github.com/<you>/still-kiroween`, `power/plugin.json:18` `<owner>` → 자리 표시가 그대로다.
20. `docs/submission/DEVPOST.md`(`[[`17곳), `KIRO_WRITEUP.md`(13곳), `DRAFT_EN.md`(17곳) → 자리 표시가 남아 있다.

## 보완 우선순위 TOP 7
| # | 작업 | 예상 시간 | 데모 영향 |
|---|---|---|---|
| 1 | **main push와 Pages 재배포 확인** (사람). 스크린샷을 추적 경로로 옮기거나 gitignore 예외 처리, `package.json`·`plugin.json` repository URL 수정 | 0.5h | 치명적. 지금은 심사 URL과 저장소가 11/28 골격이다 |
| 2 | **확장 Exorcise 연결**: `extension.ts:253`의 `getExorcism`을 `scanner/exorcise`(스냅샷 포함)로, `:263` 명령과 `:272` 패널 퇴마를 같은 WorkspaceEdit 적용 후 `sendExorcised`로 연결. vscode 어댑터 통합 테스트 1개 추가 | 2–3h | 치명적. 영상 1:35 핵심 장면이고 Must 항목. 끝나면 `.vsix`를 다시 만들어 Release 업로드 |
| 3 | **haunted-demo 샘플 재생성**: tester.json toolsSettings에 `npm publish.*` 포함, 과거 lastModified. Kiro CLI가 파일을 다시 쓰지 않게 손으로 맞추거나 make-demo-repo 결과를 바로 스냅샷. `samples.integration.test.ts` 기대값을 scary로 바로잡기 | 1h | 높음. 웹 데모에서 "금지라고 적혀 있지만 실제로는 허용"을 보여주는 유일한 장면 |
| 4 | **dead-path 오탐 줄이기**: 슬래시가 있거나 알려진 파일 확장자(md, ts, js, mjs, json, sh, py, yaml 등)로 끝나는 토큰만 경로로 보기. `<…>`, `@scope/pkg`, `.`으로 시작하는 단어, `a.b` 식별자 제외. 규칙 파일 폴더 기준 상대 경로도 확인. 회귀 테스트와 self-scan 재생성 | 2–3h | 높음. 도그푸딩 샘플과 영상 2:35 "it found ghosts in its own repo"가 믿을 만해짐 |
| 5 | **wandering 빙의 제거**: `possession.ts`에서 zero-match와 broken-hook만 있는 규칙은 빙의 `[]`. 테스트 보강 | 0.5h | 중간. api-dev에 잘못 그어진 실과 배지 깨짐이 사라짐 |
| 6 | **문서를 실제 동작에 맞추기**: 위 불일치 1·2·5·6·9·11·12·13·17·18 수정(README, DEVPOST, VIDEO_SCRIPT, DRAFT_EN, product/design/tech, Disclosure). `[[…]]`는 리포트 숫자로 채움 | 1.5h | 높음 (Presentation). 심사위원이 읽는 문장과 화면이 일치 |
| 7 | **작은 결함 정리**: 상태 표시줄 경고 배경에 hauntings 전달(`vscodeAdapters.ts:176`), "+N" 그리기, "assumes default steering inheritance" 표시(scan 결과에 cli.json 유무를 넘겨야 하는데 계약에 필드가 없음 → `docs/contract-changes.md` 제안 또는 패널에서 스냅샷 files로 판단), 확장 오늘 날짜를 로컬 기준으로 | 1.5h | 낮음–중간. 영상에 잠깐 나오는 상태 표시줄과 dogfood(15명) 화면 |

## 독립 평가 (새 리뷰 에이전트, 읽기 전용) 요약
- `hackathon.md`의 다섯 기준 점수: Impact 3, Tech 3, Design 3, Innovation 4, Presentation 1.5.
- 위 감사와 같은 결함을 따로 찾았다: 미공개 상태, Exorcise 미연결, 샘플, dead-path 오탐, wandering 빙의.
- 추가로 지적한 것:
  - 첫 화면부터 65% 오염 상태라 "이전" 모습이 없다.
  - EXORCISM과 WEB DEMO 하단 패널이 1280px 전체 폭으로 퍼져 위쪽 열과 어긋난다(스크린샷 03·04).
  - 본 조사(`docs/field-study/RESULTS.md`)를 실행하지 않았다.
- 추천 순서: 공개 → 거짓 화면 버그 → Exorcise 연결 → 조사 실행 또는 문장 삭제 → 영상 → 제출 글. 위 TOP 7과 같다.
