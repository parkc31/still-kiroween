# Requirements — haunted-room (spec B)

## Introduction
An engine that draws the scan result and runner state as a Christmas office scene. The public API is `createScene(canvas): SceneHandle` in `src/scene/index.ts` (`src/contracts.ts`).
This spec builds the style-independent **engine** (layout, corruption field, silhouette mask, character state machine, glitch, exorcism animation) and a temporary simple-shape skin, `placeholder`. Drawing goes only through the `Skin` interface in `src/contracts.ts`. The final clay skin is built in parallel by spec E (`clay-skin`, the design agent).
Source of the behavior rules: `.kiro/steering/product.md` ("Characters", "Spread"), `design.md` ("Scene behavior"). Behavior example: `docs/reference/ide-mockup/`.

## Requirement 1 — Separating the engine and the skin
1. The engine SHALL draw only through `Skin` in `src/contracts.ts`. In `createScene(canvas, skin?)`, placeholder is used when no skin is given.
2. Engine code SHALL NOT hardcode color values or shapes (the horror palette comes from `skin.horror`).
3. The silhouette is drawn offscreen with skin.drawSilhouette, then clipped to the corrupted (dither/full) cell mask and composited.
4. The `placeholder` skin SHALL implement every Skin method using only rounded rectangles, circles and lines.

## Requirement 2 — Layout
1. 1~6 agents: desks spread evenly across the floor; more than 6 shows 6 + "+N".
2. Rule props: one per ghost rule, placed on wall/shelf anchors without overlap (steering=scroll, agent profile=board, hook=clock). If there are more props than anchors, fill the anchors by severity and list the rest only.
3. SHALL return each agent's seat, character rectangle (protected area), head position (thread end point, badge position) and click area. No overlaps, all inside the scene.

## Requirement 3 — Corruption field (pure function)
1. Input: a source list `{x, y, spread}` (rule prop positions), protected rectangles, cell size 4, time phase, reducedMotion, and whether it is final.
2. Output: per-cell state (none / warn / dither / full) and the corruption ratio.
3. WHEN every spread is 0 THEN every cell SHALL be none.
4. WHEN not final THEN cells overlapping a protected rectangle SHALL always be none.
5. As spread grows, the number of corrupted cells SHALL NOT decrease (same phase).
6. WHEN reducedMotion THEN the dither phase SHALL NOT move.

## Requirement 4 — Silhouette
1. When a source has spread ≥ 0.15, compute the silhouette position: it moves from the source toward the head of the first possessed target, in proportion to spread.
2. The silhouette is drawn only inside corrupted (dither/full) cells. The visible share grows in proportion to spread. No flicker when reducedMotion.

## Requirement 5 — Character state machine
1. RunStatus.state → character state: null/idle → seated, working → working (moves around the seat on a deterministic path), switch to done → celebrate, then seated after 1.2 seconds, blocked/stalled → blocked (small ghost), waiting → waiting.
2. The same input sequence and time SHALL give the same position (fixed seed).
3. Badge: the model name when there is a run; the letters shake now and then when the agent is possessed.

## Requirement 6 — Possession thread, final stage, exorcism
1. Possession thread: rule prop → the head of each possessed target. Darker when scary.
2. When final, glitch on every character (red/cyan ±2.5 offset, some badge letters ▒░▓), 5% dark frames (off when reducedMotion).
3. Exorcised ghost: over 0.8 seconds that source's corrupted cells vanish from the outside in, then the source is removed.

## Requirement 7 — Controller
1. `createScene`: rAF loop, devicePixelRatio support, update(state), onGhostClick, onAgentClick, getStats, destroy, pause when the tab is hidden.
2. Computing one frame (corruption field + state machine) takes 4ms or less, 12ms or less including drawing (480×300, cell 4).
