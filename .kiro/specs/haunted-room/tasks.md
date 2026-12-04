# Implementation Plan — haunted-room (spec B)

> Rules: `.kiro/steering/autonomy.md`. One task per run. Check only when `Verify:` + `npm run verify` pass.
> Owns: `src/scene/**` (except `src/scene/skins/clay/**` — spec E), `tests/scene/**`. Does not make the final art. The temporary skin is shapes only.

- [x] 1. Seeded random numbers, placeholder skin (full implementation of Skin from contracts)
  - `rng.ts`, `skins/placeholder/index.ts`
  - Verify: `npx vitest run tests/scene/rng.test.ts tests/scene/skin.test.ts`
  - _Requirements: 1.1, 1.2, 1.4_

- [x] 2. Layout calculation `layout.ts` (+ property test)
  - Verify: `npx vitest run tests/scene/layout.test.ts`
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 3. Corruption field `field.ts` (+ property tests Q1~Q3)
  - Verify: `npx vitest run tests/scene/field.test.ts`
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 4. Silhouette `silhouette.ts`
  - Verify: `npx vitest run tests/scene/silhouette.test.ts`
  - _Requirements: 4.1, 4.2_

- [x] 5. Character state machine `actors.ts`
  - Verify: `npx vitest run tests/scene/actors.test.ts`
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 6. Glitch and exorcism animation `glitch.ts`, `exorcismFx.ts`
  - Verify: `npx vitest run tests/scene/glitch.test.ts tests/scene/exorcismFx.test.ts`
  - _Requirements: 6.2, 6.3_

- [x] 7. Drawing `render.ts` + `demo-state.ts` (including possession threads)
  - Verify: `npx vitest run tests/scene/render.test.ts`
  - _Requirements: 6.1, 1.1_

- [x] 8. Controller `index.ts` (click coordinate conversion split into a pure function and tested)
  - Verify: `npx vitest run tests/scene/controller.test.ts`
  - _Requirements: 7.1_

- [x] 9. Performance tests
  - Verify: `npx vitest run tests/scene/perf.test.ts`
  - _Requirements: 7.2_
