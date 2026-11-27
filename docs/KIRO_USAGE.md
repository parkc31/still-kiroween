# Kiro 활용 기록 (최종본)

제출용 "How we used Kiro" 글의 재료. 개발 중에는 `docs/kiro-usage/<브랜치>.md`에 쌓이고(hook과 builder 에이전트가 자동 기록), 제출 직전에 여기로 합친다.

## 환경 준비 (Kiro 실행 전, 사람 + Claude가 준비)
- 2026-11-26 | steering | product·tech·structure·design·autonomy 5개 작성 → Kiro가 묻지 않고 결정할 근거
- 2026-11-26 | spec | ghost-scanner·haunted-room·app-shell 3개, 작업마다 검증 명령 → 완료 조건 자동 판정
- 2026-11-26 | custom agent | builder(쓰기 범위·명령 허용/거부 규칙), reviewer(읽기 전용) → 무인 실행 안전장치
- 2026-11-26 | hook | kiro-usage-log(브랜치별 기록), self-haunt-scan(도그푸딩 재스캔)
- 2026-11-27 | spec | v2로 재구성: ghost-scanner·haunted-room·haunted-panel·kiro-extension·clay-skin 5개, 폴더 소유권이 겹치지 않게 (app-shell 삭제)
- 2026-11-27 | custom agent | spec마다 전용 에이전트 5개(scanner/scene/panel/extension/design-dev), 각자 쓰기 범위·명령 규칙·모델이 다름
- 2026-11-27 | CLI | 공식 문서 재확인: 하네스 이름 없는 headless 실행은 V2로 돈다 → V3 `permissions.rules`가 무시될 뻔했다. 루프 기본값에 `--v3` 추가
- 2026-11-27 | 하네스 | 에이전트의 "완료" 보고를 믿지 않고 루프가 직접 `npm run verify` 재실행(verify_failed → 다음 반복이 먼저 고침), 허용 범위 밖 쓰기 사후 검사(scope_violation)
- 2026-11-27 | hook | 예전 `.kiro.hook` 형식은 Kiro IDE 1.0에서 마이그레이션이 필요하다(업그레이드 배지) → 우리 훅 2개를 1.0 형식 `.kiro/hooks/still-kiroween.json` 하나로 옮김(IDE·CLI 공용, 전부 command 액션이라 크레딧 0). 브랜치 기록은 autonomy.md 절차가 맡는다
- 2026-11-27 | steering | ECC 스타터의 `git-workflow`(PR·push 지시)와 `lessons-learned`(React·ApiError 예시) always → manual. 우리 autonomy 규칙과 충돌, 그리고 **바로 우리 제품이 잡아야 할 유령의 실제 예**

- 2026-11-27 | 제품 | 판정 교체: manifest-conflict·stale-tasks → legacy-hook·legacy-agent. "파일은 있는데 Kiro 1.0/CLI V3에서 안 도는 규칙"으로 주제 통일. 공개 저장소 예비 조사에서 훅 있는 저장소 82%가 예전 형식
- 2026-11-27 | 에이전트 | 커스텀 에이전트는 기본으로 steering을 상속(문서) → 워크스페이스에서 상속 끔, file:// 한도(32파일·10만 자) 검사 스크립트

## 제출 글 목차 — 규칙이 "심사위원이 기대한다"고 적은 항목 ↔ 우리 증거
| 규칙의 항목 | 우리가 쓴 것 | 증거 파일 |
|---|---|---|
| IDE · CLI · Web · Crew 차이 | IDE: 확장 실행·IDE 훅·Specs 패널 / CLI: 무인 루프·V3 권한·headless. Web·Crew는 써 보지 않았으면 "왜 안 골랐는지"를 정직하게 | `docs/AUTONOMY.md`, 루프 로그 |
| Custom agents | spec별 5개 + reviewer, 쓰기 범위·명령 deny·모델 분리 | `.kiro/agents/*-dev.json` |
| Agent hooks | Kiro 1.0 형식 훅 1파일(IDE·CLI 공용): 규칙 저장 시 자기 재스캔(PostFileSave), 세션 종료 기록(Stop), 쓰기 감사(PostToolUse). 남겨 둔 ECC 예전 형식 훅은 자기 스캔이 잡는 실제 유령 | `.kiro/hooks/still-kiroween.json`, `.still-kiroween/hooks.jsonl` |
| Spec-driven vs vibe coding | EARS 요구사항 → 설계 → 검증 줄이 붙은 작업 → 하네스가 재검증 | `.kiro/specs/*/`, `docs/PIPELINE_REPORT.md` |
| Steering | always 6 · fileMatch(design) · manual. 제품 자체가 steering의 "부패"를 다룬다 | `.kiro/steering/` |
| MCP | Playwright MCP로 reviewer가 스크린샷 리뷰 | `.kiro/settings/mcp.json`, `docs/reviews/` |
| Property-based testing | fast-check P1–P5 (판정 엔진 성질) | `tests/scanner/*.property.test.ts` |
| Kiro powers / 3rd-party | (결정 대기) 우리 판정 규칙을 power로 배포할지 | — |
| "Kiro가 놀라게 한 순간" (심사위원 Geethanjali 가산점) | `docs/kiro-usage/*.md`의 `surprise:` 줄 모음 | `docs/kiro-usage/` |
