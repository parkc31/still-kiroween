# Still Kiroween — Image Asset Brief (hand this whole file to the image agent)

You are generating image assets for a small web app / IDE extension called **Still Kiroween**.
It shows a cozy Christmas office as a soft 3D clay diorama. When a developer's config rules go stale,
a 1-bit dithered horror effect spreads through the room. **You only make the cozy, healthy assets.**
All horror (dither, decay, glitch, fading) is applied later by code on top of your images. Do not paint any horror.

Read this whole file before generating anything. Follow the order in §6 and stop at the gate.

---

## 1. Attachments (upload these with this file)
| File | What it is | How to use it |
|---|---|---|
| `reference/style-direction-clay.png` | The approved art direction (soft 3D clay). The dark dithered blob in it is the code horror effect — **ignore it**. | Match the softness, roundness, palette and lighting. Aim much higher in material quality. |
| `reference/layout-guide.png` | 1920×1200 map of where things sit in the room. Colored boxes only, not a style reference. | Compose the room background (asset 1) to match it. |
| `reference/current-demo.png` | Today's app, drawn with code shapes. | Shows what we are replacing. It looks like flat shapes; your job is to make it look like a real handmade clay miniature. |
| `reference/current-gallery.png` | Today's poses and props, code-drawn (the human-looking characters there are being replaced by mascots). | Pose and prop *ideas* only. Do not copy the human characters or the flat look. |

---

## 2. Style bible (apply to EVERY asset)

**Look:** handmade plasticine / polymer-clay miniature, photographed in a soft studio. Slightly glossy clay with subtle
fingerprint-free smooth surfaces, very soft subsurface feel, rounded edges everywhere, no sharp corners, **no outlines**,
no line art, no cel shading, no pixel art, no vector-flat look. Think "premium stop-motion set piece", cute and cozy.

**Camera:** straight-on front view, camera very slightly above (about 10–15° looking down). Orthographic-like, minimal
perspective distortion. Same camera for every asset so they composite together.

**Light (critical for consistency):** one soft key light from the **upper left**, warm-neutral. Gentle fill from the right.
Highlight spot on each rounded form sits toward the upper left. Faint warm rim light on the lower-right edges.
Ambient occlusion where parts touch (under chin, under hat brim, where arms meet body).

**Palette (stay close; these are the app's colors):**
| Thing | Light → dark |
|---|---|
| Wall | `#6a4a63` → `#523a52` (dusty plum) |
| Floor | `#c98f61` → `#a8724c` (warm caramel wood) |
| Window frame | `#fff2da` (cream) |
| Night sky | `#3a4f8c` (deep blue) |
| Tree | `#3f9a62` → `#226640` |
| Bulbs | red `#ff8a80`/`#d33c33`, blue `#a6c8ff`/`#4a7fd6`, gold `#fff0a8`/`#e0a92c` |
| Desk | `#a8683e` → `#7a4a2c` |
| Monitor screen | `#8ff0c4` → `#45c793` (mint) |
| Skin | `#ffe1bf` → `#e9b48a` |

**Never include:** text, letters, numbers, logos, UI, watermarks, signatures, real brands, existing characters or
anything resembling a known franchise / game / film character. Everything must be original.

**Backgrounds:** asset 1 is a full opaque image. **Every other asset must be on a transparent background (PNG with alpha).**
If your tool cannot export transparency, use a perfectly flat pure magenta `#FF00FF` background with no gradient, no floor,
no shadow on it, and keep magenta out of the subject. We remove it afterwards.

**No cast shadows on the ground for transparent assets.** Code draws ground contact shadows so they can move with
animation. Keep shading and occlusion *on the object itself*.

**Scale:** all sizes below are final pixel sizes (4× the app's logical resolution). If your tool outputs a different size,
generate larger with the same aspect ratio; never smaller. Leave the stated padding so nothing touches the edges.

---

## 3. Shared prompt prefix
Start every prompt with this exact block, then add the asset's own prompt from §5:

> Handmade soft clay miniature, premium stop-motion set piece, smooth slightly glossy plasticine, rounded forms,
> no outlines, no line art, no text. Soft studio lighting: single soft key light from the upper left, gentle fill from the
> right, faint warm rim light on lower-right edges, soft ambient occlusion where parts touch. Straight-on front view,
> camera slightly above (about 12 degrees), minimal perspective. Cozy, cute, Christmas. Original design.

---

## 4. Characters — three original AI mascots (not humans)
The characters are **not people**. Each one is an original clay mascot that stands for an AI model family the app shows
running in the office. Three families only: **Claude**, **GPT**, **Grok**.

**Brand safety (strict):** these are original creatures that only evoke a personality. Do **not** use or imitate any
company logo or brand mark: no starburst / asterisk / spark shapes, no interlocking knot or hexagon-flower shapes, no
letter "X" or any letterforms, no company colors used as a logo. No text anywhere.

**Shared traits (so they look like one cast):** same clay material and lighting, about 2–2.5 heads tall overall, chunky
and toy-like, small stubby limbs, simple dot eyes with a tiny white highlight, soft cheek blush, readable at small size
(they appear about 60–80px tall in the app). Each wears one baked-in Christmas accessory. Each has a **clearly different
body shape** so they are recognizable by silhouette alone.

| Family | Character | Body and color | Personality | Baked-in Christmas accessory |
|---|---|---|---|---|
| **Claude** | **"Quill"** — a plump round ink-drop creature | Soft rounded teardrop body (point at the top, curling slightly like a calligraphy stroke), warm terracotta-coral clay `#d9825f` → `#b8603f`, cream belly patch | Calm, thoughtful, bookish; tiny round reading glasses | A chunky cream knit scarf |
| **GPT** | **"Pebble"** — a smooth pebble-shaped little helper bot | Wide rounded river-pebble body, soft mint-teal clay `#7fd3c0` → `#3e9c8a`, a small rounded dark screen-face where the eyes and mouth glow softly mint | Eager, helpful, busy | A red Santa hat with white brim and pom-pom (with a small loop at the side where a charm hangs, see ornaments) |
| **Grok** | **"Spark"** — a cheeky little imp | Small bean-shaped body with one big messy tuft of hair-like clay on top and pointy little ears, charcoal clay `#4a4652` → `#2b2830` with electric-violet accents `#9b7bff` on the tuft tips and cheeks | Mischievous, grinning, playful | A green elf hat worn crooked, gold bell at the tip |

**GPT sub-models:** the app runs three GPT variants (Sol, Terra, Luna). They use the same Pebble body; a small charm hangs
from the Santa hat loop to tell them apart: **sun** (Sol), **leaf** (Terra), **moon** (Luna). The charms are separate
images (§5.3) that code pins on.

**Poses (5 per character):**
| Pose | Description (silhouette must differ clearly) |
|---|---|
| `seated` | Sitting on an invisible stool, relaxed, limbs resting. This is the idle pose. |
| `working` | Leaning forward about 7°, small hop mid-step, both little hands raised in front as if typing. |
| `celebrate` | Both arms raised high, small jump, happy closed-eye smile. |
| `blocked` | Slumped: whole body sagging, head/top drooped forward and lower, arms hanging, sad face. |
| `waiting` | Standing, one hand raised high as if asking a question, patient face. |

**Alignment rules (important):** every pose image is 256×384, character centered horizontally, **feet resting on a
baseline 16px above the bottom edge**, same overall size in every pose of the same character (about 300px tall standing,
about 260px seated). The three characters should be roughly the same height as each other. We fine-align in post.

**Consistency workflow:** for each character, first make the `seated` pose. After it is approved, generate the other four
poses **with the approved seated image attached as the reference** ("same character, same proportions, same colors,
same accessory, new pose").

---

## 5. Asset list
Naming is exact. Save as PNG.

### 5.1 Room
| # | File | Size | Background | Prompt (after the prefix) |
|---|---|---|---|---|
| 1 | `bg-room.png` | 1920×1200 | opaque | A cozy miniature Christmas office room seen from the front, no characters, no desks, no furniture in the lower part. Back wall in dusty plum clay with very subtle soft texture. Warm caramel wooden clay floor starting at 64% of the image height (y≈768px), soft plank seams. In the upper right a rounded cream clay window frame (about x 1350–1770, y 110–440) with a cross mullion, deep blue night sky outside with a few soft snowflakes. On the left, standing on the floor, a chubby rounded clay Christmas tree (center x≈312px, about 390px wide, top near y≈370) with small glossy red, blue and gold bulbs and a soft warm glow around them. Keep the upper wall band from x 0 to 1340 mostly plain (small wall items are added later). Keep the floor below y≈920 plain and empty (desks and characters are added later). Warm cozy light inside, cool blue light from the window. Match the layout guide image. |
| 2 | `desk.png` | 640×360 | transparent | A single small rounded clay office desk in warm brown, seen from the front, wide rounded top slab (about 620px wide) on two short stubby legs, with a chunky rounded dark gray clay computer monitor standing on it slightly right of center. Monitor screen is a smooth glowing mint green with no content. Nothing else on the desk. Bottom of the legs touches the bottom edge minus 8px padding. |

### 5.2 Characters (256×384, transparent) — 3 characters × 5 poses = 15 images
Prompt = prefix + the character row from §4 (body, color, personality, accessory) + "full body, centered, original
mascot, no logo, no text" + the pose row from §4.

| # | Files |
|---|---|
| 3–7 | `quill-seated.png`, `quill-working.png`, `quill-celebrate.png`, `quill-blocked.png`, `quill-waiting.png` |
| 8–12 | `pebble-seated.png`, `pebble-working.png`, `pebble-celebrate.png`, `pebble-blocked.png`, `pebble-waiting.png` |
| 13–17 | `spark-seated.png`, `spark-working.png`, `spark-celebrate.png`, `spark-blocked.png`, `spark-waiting.png` |

Example (Quill, seated): *"[prefix] An original clay mascot named Quill: a plump round ink-drop creature, soft rounded
teardrop body with the point at the top curling slightly like a calligraphy stroke, warm terracotta-coral clay with a
cream belly patch, tiny round reading glasses, simple dot eyes, soft cheek blush, stubby arms and feet, wearing a chunky
cream knit scarf. Calm and thoughtful. Full body, centered, original mascot, no logo, no text. Sitting on an invisible
stool, relaxed, limbs resting."*

### 5.3 GPT charms (96×96, transparent)
| # | File | Prompt (after the prefix) |
|---|---|---|
| 18 | `ornament-sun.png` | Only a tiny glossy gold clay sun charm with rounded rays and a small loop on top. Nothing else. |
| 19 | `ornament-leaf.png` | Only a tiny glossy green clay leaf charm with a small loop on top. Nothing else. |
| 20 | `ornament-moon.png` | Only a tiny glossy silver clay crescent moon charm with a small loop on top. Nothing else. |

### 5.4 Rule props (192×192, transparent) — small objects that hang on the wall
Draw each in its **healthy, cheerful** state; code fades them as they rot. Keep each object about 130px wide, centered.

| # | File | Meaning | Prompt (after the prefix) |
|---|---|---|---|
| 21 | `prop-scroll.png` | a written rule | Only a small rolled parchment scroll in cream and tan clay, partly unrolled, hanging flat against a wall, a few soft embossed lines suggesting writing (no readable letters), wooden clay rod ends. |
| 22 | `prop-board.png` | an agent profile | Only a small rounded clay ID-card pinboard: a blue clay frame holding a cream card with a tiny round portrait blob and a few soft embossed lines (no readable text), two gold pins at the top corners. |
| 23 | `prop-clock.png` | a hook (automation trigger) | Only a small rounded red clay wind-up desk clock with a cream face and simple hands, and a visible **fish-hook-shaped key / handle curling out of its side**, slightly loose spring. The hook shape must be obvious. |

### 5.5 Ghost bits (transparent)
| # | File | Size | Prompt (after the prefix) |
|---|---|---|---|
| 24 | `mini-ghost.png` | 128×128 | Only a tiny cute round white clay ghost with a wavy bottom edge, two small dark dot eyes, slightly worried look, floating. |
| 25 | `silhouette.png` | 240×560 | Only a very tall, thin, faceless figure made of matte pure-black clay, long arms hanging, slightly hunched, with **two small glowing red dot eyes** near the top. Pure black body (no gray shading, no rim light), red eyes only. Code reveals it through cracks. |

### 5.6 Haunted mascot layers (256×384, transparent)
For every mascot pose in §5.2, create a `-haunted` companion (`quill-seated-haunted.png`, etc.). These 15 layers retain the original pixel-for-pixel alpha, size, baseline, silhouette and pose. Colors are converted deterministically to the fixed four-level bone/charcoal horror palette with 1-bit ordered dithering, glowing red eyes and one crooked red possession crack. The renderer clips these layers to contaminated 4×4 cells, so a character changes only where the spreading dots touch it.

Total: **40 images** (25 healthy/base assets + 15 pixel-aligned haunted mascot layers).

---

## 6. Order and gate
1. **Gate batch (stop after this and hand back):** `bg-room.png`, `quill-seated.png`, `pebble-seated.png`, `spark-seated.png`.
   We composite these into the real app side by side and a human approves the three characters before anything else is made.
2. After approval: the other 4 poses of each character (with that character's approved seated image as reference),
   then the GPT charms, then desk, props and ghost bits.
3. For every image after the first, attach the already-approved images as references and say
   "match the exact clay material, lighting direction and camera of the reference".

## 7. Checks before you hand an image back
- Light comes from the upper left; highlights on the upper-left of forms.
- No outlines, no text, no logo, no brand, no franchise look-alike.
- Transparent (or flat `#FF00FF`) background on every asset except `bg-room.png`; no ground shadow on transparent assets.
- Exact file name and size; subject not touching the edges.
- Characters: not human; recognizable by silhouette alone; same proportions, colors and accessory as that character's
  approved seated image; no logo-like shapes (no starburst/asterisk, no knot, no letter X).

## 8. Delivery
Put files in `docs/design/assets/raw/` (or send them back in a zip with the same names), plus a filled-in
`docs/design/assets/MANIFEST.md` row per image: tool and model name, date, the exact prompt you used, and any notes.

## 9. Licensing (must hold for every image)
The project is a public MIT-licensed GitHub repository submitted to a hackathon. Only use a generator whose terms
let the user own or freely use outputs, including commercially and in open-source repositories. Record the tool name and
model in the manifest. Do not upload anyone else's artwork as a style reference; only the attached reference images.
