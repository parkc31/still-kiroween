# Implementation Plan — haunted-panel (spec C)

> Rules: `.kiro/steering/autonomy.md`. Owns: `index.html`, `src/main.ts`, `src/panel/**`, `src/samples/**` (except still-kiroween.json), `tests/panel/**`, `e2e/**`, `README.md`.
> 1~7 can run in parallel on the fake engine. "(main only)" runs only on main. Panel UI colors use the design.md clay palette as CSS variables.

- [x] 1. Engine boundary and fake engine (`engine.ts`, `fakes.ts`)
  - Verify: `npx vitest run tests/panel/fakes.test.ts`
  - _Requirements: 1.1_
- [x] 2. State reducer and derived values (`state.ts`, `derive.ts`, property test)
  - Verify: `npx vitest run tests/panel/state.test.ts tests/panel/derive.test.ts`
  - _Requirements: 4.1, 2.2_
- [x] 3. UI render functions (`ui/*.ts`, `styles.css`)
  - Verify: `npx vitest run tests/panel/ui.test.ts`
  - _Requirements: 2.1, 2.2_
- [x] 4. Host bridge and mode detection (`hostBridge.ts`, `boot.ts`)
  - Verify: `npx vitest run tests/panel/hostBridge.test.ts`
  - _Requirements: 1.2, 2.3_
- [x] 5. Web demo: sample registry, Let it rot, recorded-run player, URL parameters (`webDemo.ts`, `urlParams.ts`, `src/samples/index.ts`)
  - Verify: `npx vitest run tests/panel/webDemo.test.ts tests/panel/urlParams.test.ts`
  - _Requirements: 3.1, 3.2, 3.3, 3.5_
- [x] 6. Exorcism panel and copy (`ui/detail.ts`)
  - Verify: `npx vitest run tests/panel/detail.test.ts`
  - _Requirements: 3.4_
- [x] 7. Assembly (`index.html`, `src/main.ts`, keyboard, reduced motion, `window.__stillKiroween`)
  - Verify: `npm run build`
  - _Requirements: 4.2_
- [x] 8. (main only) Real engine integration + demo sample snapshot + expected-result test
  - Replace `engine.ts` (pass the skin from `src/scene/skins/clay` to createScene, placeholder if missing), `node scripts/snapshot.mjs ../still-kiroween-demo src/samples/haunted-demo.json north-pole/gift-tracker --demo` (if the demo repository is missing, write "needs npm run demo-repo" in BLOCKED), `tests/panel/samples.integration.test.ts`
  - Verify: `npx vitest run tests/panel/samples.integration.test.ts`
- [x] 9. (main only) Dogfood sample + recorded run
  - `npm run self-scan`, copy the first 200 lines of `.still-kiroween/events.jsonl` to `src/samples/runs/demo.jsonl` (if missing, skip and record it in decisions-auto)
  - Verify: `npm run self-scan && npx vitest run tests/panel/webDemo.test.ts`
- [x] 10. (main only) e2e
  - Verify: `npm run e2e`
  - _Requirements: 4.3_
- [x] 11. (main only) README.md
  - Verify: `npm run verify`
  - _Requirements: 4.4_
