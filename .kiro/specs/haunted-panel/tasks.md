# Implementation Plan — haunted-panel (spec C)

> 규칙: `.kiro/steering/autonomy.md`. 소유: `index.html`, `src/main.ts`, `src/panel/**`, `src/samples/**`(still-kiroween.json 제외), `tests/panel/**`, `e2e/**`, `README.md`.
> 1~7은 가짜 엔진으로 병렬 가능. "(main 전용)"은 main에서만. 패널 UI 색은 design.md 클레이 팔레트를 CSS 변수로.

- [x] 1. 엔진 경계와 가짜 엔진 (`engine.ts`, `fakes.ts`)
  - 검증: `npx vitest run tests/panel/fakes.test.ts`
  - _Requirements: 1.1_
- [ ] 2. 상태 리듀서와 파생값 (`state.ts`, `derive.ts`, property test)
  - 검증: `npx vitest run tests/panel/state.test.ts tests/panel/derive.test.ts`
  - _Requirements: 4.1, 2.2_
- [ ] 3. UI 렌더 함수 (`ui/*.ts`, `styles.css`)
  - 검증: `npx vitest run tests/panel/ui.test.ts`
  - _Requirements: 2.1, 2.2_
- [ ] 4. 호스트 브리지와 모드 판별 (`hostBridge.ts`, `boot.ts`)
  - 검증: `npx vitest run tests/panel/hostBridge.test.ts`
  - _Requirements: 1.2, 2.3_
- [ ] 5. 웹 데모: 샘플 등록, Let it rot, 녹화 실행 재생기, URL 파라미터 (`webDemo.ts`, `urlParams.ts`, `src/samples/index.ts`)
  - 검증: `npx vitest run tests/panel/webDemo.test.ts tests/panel/urlParams.test.ts`
  - _Requirements: 3.1, 3.2, 3.3, 3.5_
- [ ] 6. 퇴마 패널과 복사 (`ui/detail.ts`)
  - 검증: `npx vitest run tests/panel/detail.test.ts`
  - _Requirements: 3.4_
- [ ] 7. 조립 (`index.html`, `src/main.ts`, 키보드, reduced motion, `window.__stillKiroween`)
  - 검증: `npm run build`
  - _Requirements: 4.2_
- [ ] 8. (main 전용) 실제 엔진 통합 + 데모 샘플 스냅샷 + 기대 결과 테스트
  - `engine.ts` 교체 (createScene에 `src/scene/skins/clay`의 skin 전달, 없으면 placeholder), `node scripts/snapshot.mjs ../still-kiroween-demo src/samples/haunted-demo.json north-pole/gift-tracker --demo` (데모 저장소가 없으면 BLOCKED에 "npm run demo-repo 필요"), `tests/panel/samples.integration.test.ts`
  - 검증: `npx vitest run tests/panel/samples.integration.test.ts`
- [ ] 9. (main 전용) 도그푸딩 샘플 + 녹화 실행
  - `npm run self-scan`, `.still-kiroween/events.jsonl`에서 앞 200줄을 `src/samples/runs/demo.jsonl`로 복사(없으면 건너뛰고 decisions-auto에 기록)
  - 검증: `npm run self-scan && npx vitest run tests/panel/webDemo.test.ts`
- [ ] 10. (main 전용) e2e
  - 검증: `npm run e2e`
  - _Requirements: 4.3_
- [ ] 11. (main 전용) README.md
  - 검증: `npm run verify`
  - _Requirements: 4.4_
