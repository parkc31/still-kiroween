# Requirements — haunted-panel (spec C)

## 소개
확장 사이드 패널과 웹 데모가 **같이 쓰는** 패널 앱. 장면(B) + PIPELINE 목록 + GHOSTS 목록 + 메시지 어댑터. 웹 데모 모드에서는 샘플 저장소, 녹화된 파이프라인 실행 재생, "Let it rot" 재생을 제공한다.
통합 전에는 `src/panel/fakes.ts`로 개발하고, "(main 전용)" 작업에서 `src/panel/engine.ts` 한 파일만 실제 scanner/scene으로 바꾼다. 문구는 design.md 표 그대로(영어).

## Requirement 1 — 엔진 경계와 모드
1. 패널 코드는 `src/panel/engine.ts`에서만 scan/hauntingAt/exorcise/createScene을 가져온다.
2. 모드: `host`(확장 웹뷰 — HostToPanel 메시지로 데이터 수신, PanelToHost로 요청) / `web`(웹 데모 — 내장 샘플과 녹화 실행으로 동작). 웹뷰 안에서 `acquireVsCodeApi`가 있으면 host, 없으면 web.

## Requirement 2 — 패널 UI
1. 헤더(STILL KIROWEEN · N% haunted), 장면 캔버스, PIPELINE(에이전트, 모델, 진행 막대 n/m, 상태 글자), GHOSTS(규칙 → 대상, 단계 배지 글자), 유령 0개면 "All clear. Merry Christmas.".
2. 마지막 단계에서 정상 에이전트 줄에 "Not directly affected".
3. 장면 클릭과 목록 선택이 같은 유령을 선택한다. host 모드에서 유령을 고르면 `openRule` 메시지, Exorcise는 `exorcise` 메시지.

## Requirement 3 — 웹 데모
1. 샘플: `haunted-demo`, `christmas-ready`, `still-kiroween`(있을 때만). 샘플 JSON은 `scripts/snapshot.mjs`로 만든 RepoSnapshot.
2. 녹화 실행 재생: `src/samples/runs/<name>.jsonl`(PipelineEvent 목록)을 시간 압축해 재생 → 캐릭터가 일하고 완료/막힘 연출. 녹화 파일이 없으면 캐릭터는 앉아만 있다.
3. "Let it rot": 오늘 날짜 오프셋을 0 → (마지막 단계까지 필요한 일수)로 20초 동안 올린다. 다시 누르면 처음으로.
4. Exorcise: 세션 안에서만 유령 제거 + diff 표시 + Copy fix (clipboard → textarea 대체). Undo 가능.
5. URL 파라미터 `?sample=&rot=1&seconds=&replay=<name>&select=` (데모 녹화용).

## Requirement 4 — 품질
1. 상태는 순수 리듀서로 관리 (selectSample, setRuns, setScan, rotTick, select, exorcise, undo).
2. 키보드: ↑↓ 목록 이동, Enter 선택, E 퇴마.
3. e2e(Playwright, 웹 빌드): haunted-demo 로드 → Let it rot 후 haunted % 증가 → 유령 퇴마 시 수 감소 → 스크린샷 4장 `e2e/screenshots/`.
4. README.md(영어): 소개, 웹 데모 링크 자리, 스크린샷 자리, 판정 5종, 확장 설치(.vsix / Open VSX), Pipeline report 링크, 로컬 실행, **Kiro IDE에 .vsix 설치 단계(Extensions → … → Install from VSIX)**, 심사 기간(~2027-01-29) 동안 무료·무제한 접근 문구, **Disclosure 절**(아래 그대로 유지: 기존 README의 `## Disclosure` 내용을 지우지 말 것).
