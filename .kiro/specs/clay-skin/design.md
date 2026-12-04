# Design — clay-skin (spec E)

## Files (owned by spec E)
```
src/scene/skins/clay/
├── index.ts          # export const clay: Skin
├── palette.ts        # design.md palette constants, model family → accent color/decoration
├── shapes.ts         # basic clay shapes: blob(), pill(), ball(), softShadow(), highlight()
├── room.ts           # drawBackground, drawDesk
├── props.ts          # drawProp (scroll/board/clock × stage × exorcise)
├── agent.ts          # drawAgent (5 poses, 4 hats, model decorations)
├── ghost.ts          # drawMiniGhost, drawSilhouette
├── badge.ts          # drawBadge (glitch character swaps use a fixed seed)
├── gallery.ts        # gallery layout
└── gallery.html
tests/skins/*.test.ts  # per-method call and determinism checks with a fake 2D context (call log)
docs/design/           # gallery screenshots, design notes
```

## Principles
- Build the shape functions (shapes.ts) first and draw everything by combining them → consistent texture.
- Model family: whether the name contains "Sol"/"Terra"/"Luna", otherwise "other"; null means no decoration. "other" picks one of 4 scarf colors (coral, purple, mint, pumpkin) from a hash of the first word — it must be deterministic (same name → same color, pinned by a test).
- Tests check determinism, no exceptions, call bounds (nothing drawn outside the canvas) and performance, not how the picture "looks". The human judges beauty in the gallery.

## Depth (Requirement 5)
- `shapes.ts` exports `softShadow(c, x, y, w, h, alpha)`, `rimLight(c, path, strength)` and `glow(c, x, y, r, color)`. Every file uses only these.
- Parallax: `room.ts` computes `parallax(t)` and draws the background layer at `+dx` and the foreground layer at `-dx`. `dx = 0.6 * sin(t / 1300)` (0 when reducedMotion).
- The gallery (`gallery.ts`) has a "depth close-up" section: the monitor, characters and tree at 4x zoom, so the evaluator can check shadows, rim light and glow by eye.

## Tests
- Determinism: the same arguments twice → the same call log.
- Bounds: character drawing calls stay inside a 60×80 box.
- Performance: drawing the full room + 4 characters + 3 props, averaged over 200 runs, ≤ 6ms (relative measurement on the fake context).
