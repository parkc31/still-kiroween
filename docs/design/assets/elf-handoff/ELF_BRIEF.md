# Still Kiroween — Elf Cast Brief (hand this whole folder to the image agent)

You are generating the character cast for **Still Kiroween**, a cozy Christmas office drawn as a soft 3D clay diorama.
The characters are **eight original Christmas elves**, one per agent at a desk. They replace three earlier mascots.
The room, desk, props and charms already exist and stay. **Your elves must look like they were made in the same
studio, with the same clay, the same light and the same camera as the attached assets.**

**You only make the cozy, healthy images.** All horror (dither, red eyes, cracks, decay) is applied later by code.
Do not paint any horror, darkness or sad lighting.

Read this whole file before generating anything. Follow the order in §7 and stop at each gate.

---

## 1. Attachments (all in `reference/`)

| File | What it is | How to use it |
|---|---|---|
| `01-style-direction-clay.png` | Approved art direction. | Softness, roundness and palette. Ignore the dark dithered blob (code effect) and the flat human figure (being replaced). |
| `02-room-background.jpg` | The final room (1920×1200). | Elves must composite into this room: same warm key light, same plum wall, same caramel floor. |
| `03-desk.png` | The final desk (640×360). | Each elf sits in front of and slightly left of one desk. Elves must stay readable against this brown. |
| `04-finish-ref-a.png`, `05-finish-ref-b.png` | Two earlier approved characters. | **Material and finish reference only**: clay gloss, softness, highlight size, rim light, eye and blush style, overall scale in the 256×384 frame. **Do not copy their body shapes, faces or accessories.** |
| `06-hat-charm.png` | A charm (96×96) that code hangs from the hat. | Every elf hat needs a small loop for this charm (see §4.1). |
| `07-mini-ghost.png` | A tiny ghost that code places above an elf when it is stuck. | Do not draw it. Just leave head room in the `blocked` pose. |

---

## 2. Style bible (apply to EVERY image, same as the existing assets)

**Look:** handmade plasticine / polymer-clay miniature, premium stop-motion set piece, photographed in a soft studio.
Smooth, slightly glossy clay, very soft subsurface feel, rounded edges everywhere, no sharp corners. **No outlines**,
no line art, no cel shading, no pixel art, no flat vector look. Knit or felt clothing is still sculpted in clay.

**Camera:** straight-on front view, camera very slightly above (about 12°), orthographic-like, minimal perspective.
The same camera for every image, matching `04` and `05`.

**Light (critical for consistency):** one soft warm-neutral key light from the **upper left**, gentle fill from the
right. The highlight spot on each rounded form sits toward the upper left. Faint warm rim light on the lower-right
edges. Soft ambient occlusion where parts touch (under the hat brim, under the chin, where arms meet body).

**Palette (the app's colors, do not drift):**

| Thing | Light → dark |
|---|---|
| Wall (behind elves) | `#6a4a63` → `#523a52` dusty plum |
| Floor | `#c98f61` → `#a8724c` warm caramel wood |
| Desk | `#a8683e` → `#7a4a2c` |
| Skin | `#ffe1bf` → `#e9b48a` |
| Bulb red / blue / gold | `#ff8a80`/`#d33c33` · `#a6c8ff`/`#4a7fd6` · `#fff0a8`/`#e0a92c` |
| Tree green | `#3f9a62` → `#226640` |
| Monitor mint | `#8ff0c4` → `#45c793` |
| Cream | `#fff2da` |

**Contrast rule:** an elf's main color must not be close to the wall plum, the floor caramel or the desk brown.
The colors in §4.2 were chosen for this. Do not swap them for browns, tans or dusty purples.

**Background:** transparent PNG with alpha. If transparency is impossible, use flat pure magenta `#FF00FF` with no
gradient, no floor, no shadow, and keep magenta out of the subject. It is removed afterwards.
**No cast shadow on the ground.** Code draws contact shadows so they move with animation. Keep shading on the elf.

**Never include:** text, letters, numbers, logos, UI, watermarks, real brands, or anything resembling a known
franchise, film, game, toy line, company mascot or brand symbol. No beards, no reindeer antlers. Every elf is original.

---

## 3. Shared prompt prefix

Start every prompt with this exact block, then add the shared body (§4.1), the elf line (§4.2) and the pose line (§5):

> Handmade soft clay miniature, premium stop-motion set piece, smooth slightly glossy plasticine, rounded forms, no
> outlines, no line art, no text. Soft studio lighting: single soft key light from the upper left, gentle fill from the
> right, faint warm rim light on lower-right edges, soft ambient occlusion where parts touch. Straight-on front view,
> camera slightly above (about 12 degrees), minimal perspective. Cozy, cute, Christmas. Original character, full body,
> centered, transparent background, no ground shadow.

---

## 4. The cast — eight Christmas elves

### 4.1 Shared body (identical for all eight, so they read as one crew)

> A tiny chubby Christmas elf, about 2.5 heads tall, chunky toy-like proportions: a big round head and a short
> rounded body. Soft peach clay skin, small rounded pointed ears sticking out sideways, rosy round cheek blush, a tiny
> button nose. Two simple solid black dot eyes with one tiny white highlight each, set wide apart and clearly visible.
> A small simple mouth. Stubby arms with round mitten hands, short legs with round curled-toe boots, a soft rounded
> tunic with a wide belt. A small round clay loop on the right side of the hat, near the brim, for hanging a charm.

Why these rules matter:
- **Eyes:** code later places glowing red eyes exactly on the two dots, so they must be plain black dots, never
  covered by hair, glasses, hat or hands, and in the same place in every pose of one elf.
- **Hat loop:** code hangs a 96×96 charm (`06-hat-charm.png`) from it. Keep the loop small, plain and on the right.
- **Size:** at runtime an elf is only about 60–80px tall. Shapes must read at that size; skip tiny details.

### 4.2 What changes per elf

Each elf differs in **hat silhouette** (the main tell at small size), **main color**, **hair**, and **one accessory**.
Everything else follows §4.1.

| # | Name | Main color (tunic + hat) | Trim | Hat silhouette | Hair | Accessory | Mood |
|---|---|---|---|---|---|---|---|
| 1 | **Holly** | Classic red `#d6453b` → `#a8302a` | white | Tall floppy cone, tip flopped to the right, white pom-pom | Short ginger bob | Green holly sprig with two red berries on the hat | Cheerful |
| 2 | **Fir** | Pine green `#3f9a62` → `#226640` | gold `#e0a92c` | Short cone curling into a spiral tip, small gold bell | Messy chestnut tuft | Pencil tucked behind the ear | Busy |
| 3 | **Clove** | Deep teal `#3e9c8a` → `#2a6e62` | cream | Knit beanie with a fold-up cuff and a tiny stem on top, like an acorn cap | Dark curly hair peeking out | Round thin reading glasses (eyes clearly visible through them) | Calm, bookish |
| 4 | **Frost** | Icy blue `#a6c8ff` → `#4a7fd6` | fluffy white | Earflap hat with two dangling yarn ties and a white pom-pom | Platinum fringe | Chunky white knit scarf | Quiet |
| 5 | **Plum** | Bright lavender `#b89ae0` → `#8a6cc0` | silver | Extra-long thin hat drooping down the back to the waist, tiny silver star at the tip | Long dark braids | Small striped candy cane held in one hand | Dreamy |
| 6 | **Pip** | Peppermint pink `#f2a0b8` → `#d0708e` | white with red candy stripes | Short puffy round hat like a gumdrop | Short spiky orange hair | Peppermint candy badge on the belt | Mischievous grin |
| 7 | **Bell** | Golden mustard `#f0c040` → `#c8901c` | red `#d33c33` | Two-pointed elf hat, a tiny gold bell on each point | Wavy blonde hair | Jingle bells on the boot tips | Playful |
| 8 | **Snow** | Cream white `#fff2da` → `#e8d8bc` | mint `#8ff0c4` | Rounded hood with a soft fur rim and a small pom-pom on top | Fluffy white hair | Small steaming cocoa mug (held only in `seated`, gone in other poses) | Sleepy, cozy |

**Silhouette check:** filled in solid black, the eight hats must still be told apart:
floppy cone · spiral cone · acorn beanie · earflaps · extra-long droop · gumdrop · two points · hood.

---

## 5. Poses (5 per elf, the same five as the existing characters)

| Pose | Pose line to append to the prompt |
|---|---|
| `seated` | Sitting on an invisible stool, relaxed, hands resting on the knees, gentle smile. Idle pose. |
| `working` | Leaning forward about 7 degrees, small hop mid-step, both mitten hands raised in front as if typing on a keyboard, focused little smile. |
| `celebrate` | Both arms raised high, small jump with feet slightly off the baseline, big happy open smile, eyes still the two black dots. |
| `blocked` | Slumped: whole body sagging, head drooped forward and lower, arms hanging, hat drooping, small sad frown, eyes still visible dots. Leave about 40px of empty space above the head. |
| `waiting` | Standing, one mitten raised high as if asking a question, patient small smile. |

Eyes stay open dots in every pose (no closed-eye arcs), so the red-eye overlay always has a target.

**Alignment (match `04` and `05`):**
- Every pose image is **256×384**, elf centered horizontally.
- Feet rest on a **baseline 16px above the bottom edge** (`celebrate` hovers about 12px above it).
- Same overall size in every pose of one elf: about 300px tall standing, about 260px seated, hat included.
- All eight elves have the same head and body size. Only hats change the total height. Taller hats may lean or flop
  so nothing crosses the top padding.
- At least 8px empty padding on every side.

---

## 6. Full example prompt (Holly, seated)

> Handmade soft clay miniature, premium stop-motion set piece, smooth slightly glossy plasticine, rounded forms, no
> outlines, no line art, no text. Soft studio lighting: single soft key light from the upper left, gentle fill from the
> right, faint warm rim light on lower-right edges, soft ambient occlusion where parts touch. Straight-on front view,
> camera slightly above (about 12 degrees), minimal perspective. Cozy, cute, Christmas. Original character, full body,
> centered, transparent background, no ground shadow.
> A tiny chubby Christmas elf, about 2.5 heads tall, chunky toy-like proportions: a big round head and a short rounded
> body. Soft peach clay skin, small rounded pointed ears sticking out sideways, rosy round cheek blush, a tiny button
> nose. Two simple solid black dot eyes with one tiny white highlight each, set wide apart and clearly visible. A small
> simple mouth. Stubby arms with round mitten hands, short legs with round curled-toe boots, a soft rounded tunic with a
> wide belt. A small round clay loop on the right side of the hat, near the brim, for hanging a charm.
> This elf is Holly: classic red tunic and hat with white trim, a tall floppy cone hat with the tip flopped to the
> right and a white pom-pom, short ginger bob hair, a green holly sprig with two red berries on the hat. Cheerful.
> Sitting on an invisible stool, relaxed, hands resting on the knees, gentle smile.

Attach `04-finish-ref-a.png` and `05-finish-ref-b.png` with every prompt as the material reference.

---

## 7. Order and gates

1. **Gate 1 — cast sheet.** One wide image `elf-cast-sheet.png` (2048×512, transparent): all eight elves in `seated`,
   side by side in the order of §4.2, same size, same lighting. This locks the cast. **Stop and hand back.**
2. **Gate 2 — seated set.** After approval, make `elf-<name>-seated.png` for all eight (256×384), each **with the
   approved cast sheet attached** ("same character, same proportions, same colors, same hat, same accessory").
   **Stop and hand back.**
3. **Remaining poses.** For each elf, make `working`, `celebrate`, `blocked`, `waiting` **with that elf's approved
   seated image attached** ("same character, same proportions, same colors, same hat, same accessory, new pose").

**File names (exact, lowercase):** `elf-<name>-<pose>.png` with
name ∈ `holly, fir, clove, frost, plum, pip, bell, snow` and pose ∈ `seated, working, celebrate, blocked, waiting`.
Total **40 images** plus `elf-cast-sheet.png`.

Do **not** produce `-haunted` versions. A deterministic local script makes those from your images.

---

## 8. Hand-back checklist (per image)

- [ ] 256×384, transparent, no ground shadow, 8px padding
- [ ] Clay finish, light direction and scale match `04` / `05`
- [ ] Two plain black dot eyes, open and clearly visible, same spot across this elf's poses
- [ ] Small charm loop on the right side of the hat
- [ ] Feet on the baseline (16px above bottom); head and body the same size as the other elves
- [ ] Main color matches §4.2 and stands out from the plum wall, caramel floor and brown desk
- [ ] Hat silhouette matches §4.2 and differs from the other seven
- [ ] No text, logos, brands, beards, antlers or known characters

Also return a filled `MANIFEST.md`: one row per file with name, size, tool, date and any deviation from this brief.
