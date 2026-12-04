# Implementation Plan — clay-skin (spec E)

> Rules: `.kiro/steering/autonomy.md`. Owns: `src/scene/skins/clay/**`, `tests/skins/**`, `docs/design/**`.
> Agent: design-dev. Source of truth: design.md "Art style — final". No image files, Canvas code only.

- [x] 1. Palette and basic clay shapes (`palette.ts`, `shapes.ts`: blob/pill/ball + `softShadow`·`rimLight`·`glow`) + test harness (fake 2D context)
  - Verify: `npx vitest run tests/skins/shapes.test.ts`
  - _Requirements: 1.2, 1.3, 5.4_
- [x] 2. Room background and desks (`room.ts`)
  - Verify: `npx vitest run tests/skins/room.test.ts`
  - _Requirements: 3.1, 5.2, 5.3_
- [x] 3. Characters: 5 poses × 4 hats × model decorations (`agent.ts`)
  - Verify: `npx vitest run tests/skins/agent.test.ts`
  - _Requirements: 2.1, 2.2, 2.3, 5.1_
- [x] 4. 3 rule props × stages × exorcism progress (`props.ts`)
  - Verify: `npx vitest run tests/skins/props.test.ts`
  - _Requirements: 3.2, 5.1_
- [x] 5. Badge, small ghost, silhouette (`badge.ts`, `ghost.ts`)
  - Verify: `npx vitest run tests/skins/ghost.test.ts tests/skins/badge.test.ts`
  - _Requirements: 3.3_
- [x] 6. Assemble the Skin in `index.ts` + determinism and performance tests
  - Verify: `npx vitest run tests/skins/index.test.ts`
  - _Requirements: 1.1, 1.3, 4.3_
- [x] 7. Gallery page (`gallery.html`, `gallery.ts`) — the human reviews it at G1
  - Verify: `npm run build`
  - _Requirements: 4.1_
- [ ]* 8. Save gallery screenshots
  - Verify: `npx playwright test tests/skins/gallery.e2e.ts`
  - _Requirements: 4.2_

> After the required tasks are done, the harness runs the design evaluation and, if it fails, appends task `9.N` to the end of this list. Agents do not add tasks to this file or change `Verify:` lines themselves (the integrity check catches it).

- [x] 9.1 Apply design evaluation round 1 feedback — fix only the "To fix" items in docs/reviews/design-eval-1.md (no scope expansion)
  - Verify: `npm run verify`

- [x] 9.2 Apply design evaluation round 2 feedback — fix only the "To fix" items in docs/reviews/design-eval-2.md (no scope expansion)
  - Verify: `npm run verify`

- [x] 9.3 Apply design evaluation round 3 feedback — fix only the "To fix" items in docs/reviews/design-eval-3.md (no scope expansion)
  - Verify: `npm run verify`

- [x] 9.4 Apply design evaluation round 4 feedback — fix only the "To fix" items in docs/reviews/design-eval-4.md (no scope expansion)
  - Verify: `npm run verify`
