# Implementation Plan — clay-skin (spec E)

> 규칙: `.kiro/steering/autonomy.md`. 소유: `src/scene/skins/clay/**`, `tests/skins/**`, `docs/design/**`.
> 담당 에이전트: design-dev. 기준: design.md "화풍 — 확정". 이미지 파일 금지, Canvas 코드만.

- [x] 1. 팔레트와 클레이 기본 도형 (`palette.ts`, `shapes.ts`: blob/pill/ball + `softShadow`·`rimLight`·`glow`) + 테스트 하네스(가짜 2D context)
  - 검증: `npx vitest run tests/skins/shapes.test.ts`
  - _Requirements: 1.2, 1.3, 5.4_
- [x] 2. 방 배경과 책상 (`room.ts`)
  - 검증: `npx vitest run tests/skins/room.test.ts`
  - _Requirements: 3.1, 5.2, 5.3_
- [x] 3. 캐릭터: 포즈 5종 × 모자 4종 × 모델 장식 (`agent.ts`)
  - 검증: `npx vitest run tests/skins/agent.test.ts`
  - _Requirements: 2.1, 2.2, 2.3, 5.1_
- [x] 4. 규칙 소품 3종 × 단계 × 퇴마 진행도 (`props.ts`)
  - 검증: `npx vitest run tests/skins/props.test.ts`
  - _Requirements: 3.2, 5.1_
- [x] 5. 배지, 작은 유령, 실루엣 (`badge.ts`, `ghost.ts`)
  - 검증: `npx vitest run tests/skins/ghost.test.ts tests/skins/badge.test.ts`
  - _Requirements: 3.3_
- [x] 6. `index.ts`로 Skin 조립 + 결정성·성능 테스트
  - 검증: `npx vitest run tests/skins/index.test.ts`
  - _Requirements: 1.1, 1.3, 4.3_
- [x] 7. 갤러리 페이지 (`gallery.html`, `gallery.ts`) — 사람이 G1에서 본다
  - 검증: `npm run build`
  - _Requirements: 4.1_
- [ ]* 8. 갤러리 스크린샷 저장
  - 검증: `npx playwright test tests/skins/gallery.e2e.ts`
  - _Requirements: 4.2_

> 하네스가 필수 작업 완료 뒤 디자인 평가를 돌리고, 미달이면 이 목록 끝에 `9.N` 작업을 추가한다. 에이전트는 이 파일에 직접 작업을 추가하거나 `검증:` 줄을 바꾸지 않는다 (무결성 검사가 잡는다).

- [x] 9.1 디자인 평가 1회차 피드백 반영 — docs/reviews/design-eval-1.md 의 "고칠 것"만 고친다 (범위 확장 금지)
  - 검증: `npm run verify`

- [x] 9.2 디자인 평가 2회차 피드백 반영 — docs/reviews/design-eval-2.md 의 "고칠 것"만 고친다 (범위 확장 금지)
  - 검증: `npm run verify`

- [x] 9.3 디자인 평가 3회차 피드백 반영 — docs/reviews/design-eval-3.md 의 "고칠 것"만 고친다 (범위 확장 금지)
  - 검증: `npm run verify`

- [x] 9.4 디자인 평가 4회차 피드백 반영 — docs/reviews/design-eval-4.md 의 "고칠 것"만 고친다 (범위 확장 금지)
  - 검증: `npm run verify`
