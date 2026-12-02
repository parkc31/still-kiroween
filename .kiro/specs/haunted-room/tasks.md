# Implementation Plan — haunted-room (spec B)

> 규칙: `.kiro/steering/autonomy.md`. 한 실행에 작업 하나. `검증:` + `npm run verify` 통과 시에만 체크.
> 소유: `src/scene/**`(단 `src/scene/skins/clay/**` 제외 — spec E), `tests/scene/**`. 최종 그림은 만들지 않는다. 임시 skin은 도형만.

- [x] 1. 시드 난수, placeholder skin (contracts의 Skin 전체 구현)
  - `rng.ts`, `skins/placeholder/index.ts`
  - 검증: `npx vitest run tests/scene/rng.test.ts tests/scene/skin.test.ts`
  - _Requirements: 1.1, 1.2, 1.4_

- [x] 2. 배치 계산 `layout.ts` (+ property test)
  - 검증: `npx vitest run tests/scene/layout.test.ts`
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 3. 오염 필드 `field.ts` (+ property tests Q1~Q3)
  - 검증: `npx vitest run tests/scene/field.test.ts`
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 4. 실루엣 `silhouette.ts`
  - 검증: `npx vitest run tests/scene/silhouette.test.ts`
  - _Requirements: 4.1, 4.2_

- [x] 5. 캐릭터 상태 기계 `actors.ts`
  - 검증: `npx vitest run tests/scene/actors.test.ts`
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 6. 글리치와 퇴마 애니메이션 `glitch.ts`, `exorcismFx.ts`
  - 검증: `npx vitest run tests/scene/glitch.test.ts tests/scene/exorcismFx.test.ts`
  - _Requirements: 6.2, 6.3_

- [x] 7. 그리기 `render.ts` + `demo-state.ts` (빙의 실 포함)
  - 검증: `npx vitest run tests/scene/render.test.ts`
  - _Requirements: 6.1, 1.1_

- [x] 8. 컨트롤러 `index.ts` (클릭 좌표 변환은 순수 함수로 분리해 테스트)
  - 검증: `npx vitest run tests/scene/controller.test.ts`
  - _Requirements: 7.1_

- [x] 9. 성능 테스트
  - 검증: `npx vitest run tests/scene/perf.test.ts`
  - _Requirements: 7.2_
