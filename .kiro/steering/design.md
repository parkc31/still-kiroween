---
inclusion: fileMatch
fileMatchPattern: "src/scene/**,src/panel/**,src/extension/**,tests/skins/**,index.html,**/*.css,e2e/**"
name: design
description: Art style (soft 3D clay + Buckshot Roulette-style horror, final) and scene and panel behavior rules. Effect parameters, layout, accessibility, English wording.
---

# Design rules

Reference mockup (an example of behavior, not the final art style): `docs/reference/ide-mockup/still-kiroween-ide-mockup.html` and screenshots 1~6.

## Art style — final: D. Soft 3D clay (2026-11-27)
Reference: D in `docs/reference/style/cozy-styles.png`, working code in the `D()` function of `docs/reference/style/styles.html`. **The design agent (design-dev, spec `clay-skin`) makes the detailed assets.**

### Cozy (normal) — a squishy toy room
- Every shape is rounded: large corner radii, no sharp corners. No lines (outlines).
- Texture: a key light from the top left → a **radial gradient** on every shape (bright side at the top left), and a **soft elliptical shadow** on the floor. One highlight dot.
- Lighting: cold navy blue outside the window; inside, warm orange bloom from the tree and lights.
- Base palette (a starting point; the design agent refines it): wall #6a4a63→#523a52, floor #c98f61→#a8724c, window frame #fff2da, night sky #3a4f8c, tree #3f9a62→#226640, lights red #ff8a80/#d33c33 · blue #a6c8ff/#4a7fd6 · gold #fff0a8/#e0a92c, desk #a8683e→#7a4a2c, monitor screen #8ff0c4→#45c793, skin #ffe1bf→#e9b48a.
- Characters: 2.5 heads tall (big head, short body), two dot eyes + blush. **Each model family has its own accent**: GPT-5.6 Sol = golden sun ornament/orange scarf, Terra = green leaf ornament/olive scarf, Luna = silver moon ornament/sky-blue scarf, other models (Claude, Qwen, GLM, etc.) = star ornament, with a scarf color picked from 4 colors (coral, purple, mint, pumpkin) by a hash of the model family name (the first word before a space, e.g. Claude·Qwen3·GLM-5); the same family always gets the same color. Characters must stay distinguishable even without GPT-5.6 on the Free plan. With no model (an agent sitting and resting), only a Christmas hat and no ornament. Hat types (Santa · elf · earmuffs · beanie) change with agent order to tell them apart.
- Poses: seated (sitting, breathing a little) · working (moving with small bounces, hands typing) · celebrate (both arms up + sparkle) · blocked (slumped shoulders + a small ghost above the head) · waiting (one hand raised).
- Rule props: scroll (a rolled parchment scroll, steering) · board (a small board of ID badges and task cards pinned to the wall, agent profiles — legacy-agent ghosts) · clock (a wind-up desk clock, hooks). Props fade slightly as the stage rises (cute → suspicious → scary).
- Badge: a dark purple pill shape + white text, above the character's head.

### Depth recipe (added 2026-11-28 — "make it look 3D" feedback) — create depth with Canvas 2D, without real 3D
The evaluator (docs/design/RUBRIC.md 'clay depth') grades with these items. Apply to every element:
1. **Consistent key light:** the light source is always at the top left. The bright center of the radial gradient points the same way on every shape.
2. **Contact shadow:** a soft ellipse under every object that touches the floor (wider than tall, opacity 0.25~0.35, blurred). A character's shadow size changes with the pose (smaller when jumping).
3. **Rim light:** a faint, warm 1px light on the edge opposite the light (bottom right). Still no outlines.
4. **Overlap shadow (AO):** a dark, soft gradient where things meet, such as under desks, behind monitors and at the base of the tree.
5. **Layer parallax:** the background (wall, window) and foreground (desks, characters) sway slowly in opposite directions by ±0.6 logical pixels with `c.t` (period of 8 seconds or more, deterministic). Still when `reducedMotion`.
6. **Light bloom:** a small additive (lighter) glow around the tree lights and monitor screens, within a 12 logical pixel radius.
These rules match Requirement 5 of spec `clay-skin`. Whether to switch to a 3D renderer is decided at G1 after looking at the gallery (docs/design/CLAY3D-OPTION.md).

### Horror (corruption) — Buckshot Roulette-style, final
- Corrupted cells are **coarse dither dots** (cells of 3~4 logical pixels, Bayer 4×4), 4 bone-color levels `#090808 · #282422 · #7c746a · #ece4d6` + accent red `#b0101a`. Pixels that were reddish become the accent.
- Lower the gamma (≈0.8) and raise contrast with a **strong spotlight** falling from above the corruption center. The outside sinks into black.
- Silhouette: a tall, thin black figure + two red dot eyes. Visible only inside corrupted cells.
- Final-stage glitch: characters offset ±2.5 in red/cyan, some badge letters ▒░▓.

### What the design agent shows the human
- `src/scene/skins/clay/gallery.html`: one page with 4 characters × 5 poses, 3 props × 3 stages, the silhouette, the badge, and the full room (normal / spreading / final stage).
- At G1 the human looks at this gallery and writes numbered fixes.

## Scene behavior (final)
- Logical coordinates 480×300 (`SCENE_WIDTH/HEIGHT`); the canvas is scaled by devicePixelRatio to stay sharp.
- Layers: background → props (tree, window, lights, **rule props**) → desks → characters → [corruption post-process] → silhouette → possession threads → badges and speech bubbles → selection marker.
- **Rule props:** one prop on the wall/shelf per ghost rule (steering = scroll, agent profile = task card board, hook = broken clock). The center of the spread.
- **Corruption post-process:** a 4×4 logical pixel grid. Cell center distance `d = hypot(dx, dy × 1.15)`, radius `R = spread × scene diagonal`. `R − d ≥ 12` fully corrupted, `0 ≤ R − d < 12` dither edge (Bayer 4×4), `−14 < R − d < 0` darkened warning. Corruption color = the original brightness mapped to the 4 horror palette levels + accent red for reddish pixels.
- **Protection:** while spread < 1, every character rectangle is excluded from corruption.
- **Silhouette:** from spread ≥ 0.15. Visible only inside corrupted cells (through the cracks). It moves from the rule prop toward the first possessed target in proportion to `spread`. Flickers on a cycle of about 3 seconds; shown fixed with reduced motion.
- **Possession thread:** rule prop → above the possessed target's head. Dotted, flowing slowly. The color darkens when the stage is scary.
- **Final-stage glitch:** every character is drawn twice, offset ±2.5 in red/cyan, some badge letters are replaced with ▒░▓, and the screen darkens with 5% probability (off with reduced motion).
- **Exorcism effect:** over 0.8 seconds, that rule's corrupted cells vanish in reverse (outside → inside).
- **Character state machine:** idle (sitting at its own desk) → working (gets up, moves around the desk + types) → celebrate (1.2 seconds, "✓ task") → blocked (a small ghost attached) → waiting (hand raised, waiting). State is decided only by RunStatus.state.

## Panel layout (extension side panel = web demo body)
From the top: header (STILL KIROWEEN · N% haunted) → scene canvas → PIPELINE (per-loop agent, model, progress bar, n/m) → GHOSTS (rule → targets, with stage badge text) → web demo only: sample picker, "Let it rot" button, Demo badge.

## Editor integration (extension)
- Diagnostic source name `Still Kiroween`. possessing·zombie = Error (red squiggle), wandering = Warning.
- Hover: Why it's a ghost / Possesses (agent + model) / Neglected N days / Quick Fix link.
- Explorer decoration: a 👻 badge on ghost rule files.
- Status bar: `👻 N ghosts · M agents working · K denied`. Red background at the final stage.

## English wording (use as is)
| Place | Wording |
|---|---|
| Title/subtitle | Still Kiroween / Your .kiro is haunted. |
| Stages | Cute / Suspicious / Scary |
| Hover headings | Why it's a ghost / Possesses / Neglected / What it does |
| Buttons | Exorcise / Undo / Copy fix / Let it rot |
| No ghosts | All clear. Merry Christmas. |
| Healthy agent (final stage) | Not directly affected |
| Final-stage status | The whole office is rotting |
| Demo marker | Demo |

## Accessibility
- Never show the stage by color alone (use text badges). Contrast 4.5:1 or higher. Respect `prefers-reduced-motion`. The panel lists provide all scene information as text.
