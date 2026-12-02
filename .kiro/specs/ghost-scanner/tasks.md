# Implementation Plan — ghost-scanner (spec A)

> 규칙: `.kiro/steering/autonomy.md`. 한 실행에 작업 하나. 각 작업은 `검증:` 명령과 `npm run verify`가 통과해야 체크한다.
> 소유 폴더: `src/scanner/**`, `tests/scanner/**`, `scripts/snapshot.mjs`, `scripts/self-scan-summary.ts`, `docs/scanner.md`, `src/samples/still-kiroween.json`(self-scan 생성물).

- [x] 1. 기초: 경로, 날짜, 스냅샷 정규화, 테스트 픽스처
  - `src/scanner/paths.ts`, `dates.ts`, `snapshot.ts`(normalizeSnapshot, buildSnapshot), `tests/scanner/fixtures.ts`(makeSnapshot 빌더)
  - 검증: `npx vitest run tests/scanner/paths.test.ts tests/scanner/snapshot.test.ts`
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. 규칙 파서
  - [x] 2.1 front matter와 steering 파서 (`frontmatter.ts`, `parse/steering.ts`) — inclusion 기본값, 쉼표 패턴, 깨진 YAML 처리
    - 검증: `npx vitest run tests/scanner/steering.test.ts`
    - _Requirements: 2.1, 2.2_
  - [x] 2.2 에이전트 파서 (`parse/agents.ts`) — json/md, file:// resources, 기본 에이전트
    - 검증: `npx vitest run tests/scanner/agents.test.ts`
    - _Requirements: 2.3, 2.4, 4.4_
  - [x] 2.3 hook 파서(예전 .kiro.hook + v1 JSON)와 에이전트 legacy 키 기록 (`parse/hooks.ts`, `parse/agents.ts` 보강)
    - 검증: `npx vitest run tests/scanner/hooks.test.ts tests/scanner/agents.test.ts`
    - _Requirements: 2.5, 2.6_

- [x] 3. 판정기 5종
  - [x] 3.1 dead-path (`detect/deadPath.ts`) — 코드 블록 제외, URL·glob 제외, 디렉터리 접두사
    - 검증: `npx vitest run tests/scanner/deadPath.test.ts`
    - _Requirements: 3.1, 3.6_
  - [x] 3.2 legacy-hook, legacy-agent (`detect/legacyHook.ts`, `detect/legacyAgent.ts`) — tech.md 트리거 대응표 전부, enabled:false·userTriggered 제외, legacy-agent 세 경우(a 불일치 scary · b 일치 · c 미변환) — 3.6.2 실측 형식 픽스처(`kiroUpgrade` 포함)로
    - 검증: `npx vitest run tests/scanner/legacyHook.test.ts tests/scanner/legacyAgent.test.ts`
    - _Requirements: 3.2, 3.3, 3.6_
  - [x] 3.3 zero-match, broken-hook (broken-hook은 v1 JSON hook만)
    - 검증: `npx vitest run tests/scanner/zeroMatch.test.ts tests/scanner/brokenHook.test.ts`
    - _Requirements: 3.4, 3.5, 3.6_

- [x] 4. 유령 조립과 빙의
  - [x] 4.1 `possession.ts` — product.md 빙의 규칙 1~4 각각 테스트
    - 검증: `npx vitest run tests/scanner/possession.test.ts`
    - _Requirements: 4.3, 4.4_
  - [x] 4.2 `index.ts`의 `scan()` — 판정 실행, kind/maxStage 결정, healthyRules, 결정적 정렬
    - 검증: `npx vitest run tests/scanner/scan.test.ts`
    - _Requirements: 3.7, 4.1, 4.2, 4.5_

- [ ] 5. 번짐과 퇴마
  - [x] 5.1 `haunting.ts` — spread 공식, final, 단계, 날짜 역전 처리
    - 검증: `npx vitest run tests/scanner/haunting.test.ts`
    - _Requirements: 5.1, 5.2, 5.3_
  - [ ] 5.2 `exorcise.ts` — 증거 코드별 diff/note/edits
    - 검증: `npx vitest run tests/scanner/exorcise.test.ts`
    - _Requirements: 6.1, 6.2, 6.3_

- [ ] 6. Property-based tests (fast-check) P1~P5
  - `tests/scanner/arbitraries.ts`, `tests/scanner/properties.test.ts`
  - 검증: `npx vitest run tests/scanner/properties.test.ts`
  - _Requirements: 1.4, 4.5, 5.2_

- [ ] 7. 스냅샷 도구 `scripts/snapshot.mjs` + `scripts/self-scan-summary.ts`
  - 의존성 없이 Node 표준 모듈만. 이 저장소에 실행해서 JSON이 RepoSnapshot 형태인지 확인하는 테스트(`tests/scanner/snapshotScript.test.ts`, child_process로 실행, 결과 파일은 OS 임시 폴더)
  - `npm run self-scan`이 끝까지 돌고 유령 요약(또는 All clear.)을 출력해야 한다
  - 검증: `npx vitest run tests/scanner/snapshotScript.test.ts && npm run self-scan`
  - _Requirements: 7.1, 7.2, 7.3_

- [ ] 8. 공개 API 정리와 문서
  - `src/scanner/index.ts`가 `scan`, `hauntingAt`, `exorcise`를 contracts 타입으로 내보내는지 타입 테스트(`tests/scanner/api.test.ts`), `docs/scanner.md`에 판정 규칙·예시 3개
  - 검증: `npx vitest run tests/scanner/api.test.ts && npm run verify`
  - _Requirements: 전체_

- [ ] 9. Kiro power (`power/plugin.json`, `power/skills/exorcise-stale-rules/SKILL.md`)
  - design.md "Kiro power" 절의 형식 그대로. SKILL.md는 영어, 증거 코드 5종마다 찾는 법·위험·고치는 법·예시
  - `tests/scanner/power.test.ts`: plugin.json 필수 필드와 keywords 개수(5~10), SKILL.md front matter, 본문에 GRACE_DAYS 값과 트리거 대응표의 v1 이름들(SessionStart, Stop, PostFileSave 등)이 있는지
  - 검증: `npx vitest run tests/scanner/power.test.ts && npm run verify`
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [ ]* 10. 성능: 파일 5,000개 스냅샷 스캔이 200ms 안
  - 검증: `npx vitest run tests/scanner/perf.test.ts`
