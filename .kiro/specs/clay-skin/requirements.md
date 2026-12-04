# Requirements — clay-skin (spec E, design agent)

## Introduction
Implement the `Skin` in `src/contracts.ts` in a **soft 3D clay** style. Owner: design agent `design-dev` (GPT model).
Source of truth: the "Art style — final" section of `.kiro/steering/design.md`; reference: `D()` in `docs/reference/style/styles.html` (only a starting point; polish it far beyond that).
Draw with Canvas 2D code only, no image files (gradients, soft shadows, rounded shapes). Work in parallel with the engine (spec B) and meet it only through the `Skin` interface.

## Requirement 1 — Skin implementation
1. `src/scene/skins/clay/index.ts` implements every `Skin` method and exports `clay`.
2. The horror palette uses the design.md values as is (`horror.levels`, `horror.accent`).
3. Every method draws the same picture for the same input (random numbers use a fixed seed; animate only with `c.t`). Minimal motion when `reducedMotion`.

## Requirement 2 — Characters
1. Clay characters 2.5 heads tall. Animate 5 poses (seated, working, celebrate, blocked, waiting) with `frame` 0..1.
2. Accents per model family (design.md table): Sol/Terra/Luna/other, and no model. 4 hats by agent order.
3. Fits within 60×80 logical pixels, and the characters are distinguishable from each other in a 470px-wide panel.

## Requirement 3 — Room and props
1. Background: wall, floor, window (falling snow), tree and lights (light bloom), desks and monitors.
2. 3 rule props (scroll, board, clock) × 3 stages (how faded: cute/suspicious/scary) + exorcism progress (restored with a sparkle as `exorcise` goes 0..1).
3. Badge (model name, glitch 0..1), small ghost, silhouette (a tall, thin black figure + red eyes).

## Requirement 4 — Gallery and human review
1. `src/scene/skins/clay/gallery.html` (+ `gallery.ts`): 4 characters × 5 poses, 3 props × 3 stages, badge, small ghost and silhouette, and the full room in 3 states (normal / spreading / final stage — imitate the spread with the haunt approach in `docs/reference/style/styles.html`).
2. A script `tests/skins/gallery.e2e.ts` that saves a gallery screenshot with Playwright to `docs/design/gallery-<date>.png` (if the e2e config cannot be reused, skip it in vitest instead of `node scripts/` and ask for a human check in BLOCKED).
3. Performance: drawing one frame of the full room takes 6ms or less (measured at 480×300, DPR 2).

## Requirement 5 — Depth (added 2026-11-28)
**Background:** feedback that it "just looks 2D". Create depth inside Canvas 2D instead of switching to real 3D. The human decides at G1 whether to switch.
1. Every shape SHALL follow items 1~4 of the "Depth recipe" in design.md (consistent key light, contact shadow, rim light, overlap shadow). No outlines.
2. The background and foreground SHALL move slowly in opposite directions with `c.t`, within ±0.6 logical pixels (parallax). WHEN `reducedMotion` THEN they SHALL NOT move. The same `c.t` SHALL give the same picture.
3. There SHALL be light bloom within a 12 logical pixel radius around the lights and monitor screens.
4. `softShadow()`, `rimLight()` and `glow()` in `shapes.ts` create these effects in one place, and other files do not create new gradients directly (consistent texture).
5. Adding depth SHALL still keep within the 6ms performance limit (Requirement 4.3).
6. Evaluation loop: when the required tasks are done, the harness calls the evaluator (reviewer) to grade with `docs/design/RUBRIC.md`. A score of 4 or more on all 4 criteria passes; otherwise the "To fix" items are added as task `9.N` (at most 3 times). Do not touch anything outside that task's `To fix` list.
