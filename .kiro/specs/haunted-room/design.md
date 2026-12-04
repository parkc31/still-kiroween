# Design — haunted-room (spec B)

## Files (owned by spec B)
```
src/scene/
├── index.ts            # createScene — the only place with DOM/canvas
├── skins/placeholder/  # temporary skin (shapes only)
├── layout.ts           # computeLayout(agents, ghosts) → Layout
├── field.ts            # computeField(...) → { cells: Uint8Array, ratio }  (0 none,1 warn,2 dither,3 full)
├── silhouette.ts       # silhouetteAt(...) position + compositing with the corruption mask
├── actors.ts           # character state machine stepActors(prev, runtimes, dt, seed)
├── glitch.ts           # glitch parameters (deterministic, seeded)
├── exorcismFx.ts       # exorcism animation progress
├── rng.ts              # mulberry32
├── render.ts           # renderFrame(ctx, state, fx, skin) — fixed drawing order
└── demo-state.ts       # 4 SceneStates for development (0 ghosts / spreading / silhouette / final stage)
tests/scene/*.test.ts
```

## Flow
`index.ts` every frame: `stepActors` → `computeField` → `renderFrame` (draw with the skin; corrupted cells read the pixels below and repaint them in the horror palette) → save hitboxes and ratios.
Only the corruption painting needs canvas pixel access, so it lives in render.ts. field/actors/silhouette/glitch are pure functions (tested in node).

## Corruption field calculation
- Source radius `R = spread × hypot(480, 300)`. Cell center `d = hypot(dx, dy × 1.15)`, `e = R − d`. With several sources, max(e).
- `e ≥ 12` full, `0 ≤ e < 12` dither (dither if Bayer[(row+phase)%4][col%4] < e × 1.4, otherwise none), `−14 < e < 0` warn (Bayer < (e+14) × 0.6), otherwise none.
- Protection: when final=false, cells overlapping a protected rectangle are none.

## Tests
- field (property): Q1 spread 0 → all none, Q2 monotonic spread → monotonic corruption count, Q3 final=false → protected cells none.
- actors: state transition table, determinism.
- layout (property): 1..10 agents + 0..8 ghosts → no overlap, inside the scene.
- render: the 4 demo-states draw with the placeholder skin without exceptions (in node, check call counts on a fake 2D context object).
- perf: computeField + stepActors averaged over 200 runs ≤ 4ms.
