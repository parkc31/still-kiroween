# Requirements — kiro-extension (spec D)

## 소개
Kiro IDE(Code OSS 기반, Open VSX) 확장 호스트. 워크스페이스의 `.kiro`를 스캔해 편집기 진단·호버·Quick Fix·탐색기 배지·상태 표시줄을 제공하고, 사이드 패널 웹뷰에 패널 앱(spec C 빌드 `dist/`)을 띄워 데이터를 보낸다. 러너 상태(`.still-kiroween/runs/*.json`)를 감시해 패널에 전달한다.
`vscode` import는 `src/extension/**`에서만. 로직은 vscode 없는 순수 모듈로 분리해 node에서 테스트한다. 통합 전에는 `src/extension/fakes.ts`(가짜 scan)로 개발, "(main 전용)" 작업에서 `src/extension/engine.ts`만 교체.

## Requirement 1 — 활성화와 스냅샷
1. `.kiro`가 있는 워크스페이스에서 활성화된다 (`workspaceContains:.kiro`, package.json에 이미 선언됨).
2. 스냅샷: 워크스페이스 파일 목록(`.gitignore`·node_modules·dist 제외, 최대 20,000개), `.kiro/**`와 package.json 내용, `.kiro/**` 파일별 날짜 = `git log -1 --format=%cs -- <file>` (git 없거나 실패하면 파일 mtime 날짜). `source: 'workspace'`, `scannedAt` = 오늘.
3. git 날짜 조회는 파일당 한 번, 결과 캐시. 저장 이벤트마다 그 파일만 다시 조회.

## Requirement 2 — 편집기 통합
1. DiagnosticCollection `Still Kiroween`: possessing·zombie → Error, wandering → Warning. 줄 = Evidence.line (없으면 0).
2. HoverProvider: 유령 줄에 Why it's a ghost / Possesses(에이전트 + 그 에이전트를 돌리는 루프가 있으면 모델) / Neglected N days / What it does.
3. CodeActionProvider: Quick Fix "Exorcise: <title>" — Exorcism.edits를 WorkspaceEdit로 적용. edits가 비면 diff를 보여주는 문서를 연다.
4. FileDecorationProvider: 유령 규칙 파일에 👻 배지.
5. StatusBarItem: `👻 N ghosts · M agents working · K denied` (K는 events.jsonl의 denied 수가 있으면). 마지막 단계 유령이 있으면 경고 배경.

## Requirement 3 — 패널 웹뷰
1. WebviewViewProvider `stillKiroween.room`: `dist/index.html` 자산을 웹뷰 URI로 바꿔 로드, CSP 설정(스크립트 nonce).
2. 패널 `ready` → `scan` 메시지 전송. 러너 상태 바뀌면 `runs` 메시지. `openRule` → 해당 파일·줄 열기. `exorcise` → Quick Fix와 같은 편집 적용 후 `exorcised`.

## Requirement 4 — 감시와 성능
1. FileSystemWatcher: `.kiro/**`, `package.json`, 락파일 → 300ms 디바운스 후 재스캔. `.still-kiroween/runs/*.json` → runs 갱신.
2. 재스캔은 UI를 막지 않는다 (비동기, 진행 중 중복 요청은 하나로 합침).
3. 매일 자정 이후 첫 포커스에 오늘 날짜로 재계산 (방치 일수 갱신).

## Requirement 5 — 명령과 패키징
1. 명령: `stillKiroween.rescan`, `stillKiroween.exorcise`(현재 커서의 유령), `stillKiroween.showReport`(docs/PIPELINE_REPORT.md 열기).
2. `npm run package`가 `.vsix`를 만든다. `.vscodeignore`는 사람이 관리.
