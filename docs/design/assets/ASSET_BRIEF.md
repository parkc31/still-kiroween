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
| `reference/current-gallery.png` | Today's character poses and props, code-drawn. | Pose and prop *ideas* to keep (silhouettes, what each object means). Do not copy the flat look. |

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

## 4. Characters — how they are assembled
The app shows up to 6 agent characters at once. To keep them consistent and cheap, a character is built from layers
that code stacks at the same anchor point:

1. **Body in a pose** (5 poses). Sweater is **plain light-gray clay** (`#d9d4d0`) so code can recolor it red/blue/green/purple.
   No hat, no scarf, short brown hair `#76503d`. Same face in every pose: 2.5-head-tall chibi, big round head,
   two small dark dot eyes, soft pink cheek blush, tiny smile or neutral mouth, stubby arms, short legs, dark brown boots.
2. **Scarf** (1 image), plain white clay so code can recolor it.
3. **Hat** (4 kinds), in their own colors.
4. **Ornament** (4 kinds), a small charm pinned to the hat that tells the AI model family.

**Alignment rules (important):** every body image is 256×384, figure centered horizontally, **boots resting on a baseline
16px above the bottom edge**, head the same size in every pose (head diameter ≈ 110px), and the head center at about
x=128, y=150 (except *blocked*, where the head droops lower by ~18px). Hats, scarf and ornaments are drawn so they fit that
head/neck. We fine-align in post; consistent head size matters more than exact pixels.

---

## 5. Asset list
Naming is exact. Save as PNG.

### 5.1 Room
| # | File | Size | Background | Prompt (after the prefix) |
|---|---|---|---|---|
| 1 | `bg-room.png` | 1920×1200 | opaque | A cozy miniature Christmas office room seen from the front, no people, no desks, no furniture in the lower part. Back wall in dusty plum clay with very subtle soft texture. Warm caramel wooden clay floor starting at 64% of the image height (y≈768px), soft plank seams. In the upper right a rounded cream clay window frame (about x 1350–1770, y 110–440) with a cross mullion, deep blue night sky outside with a few soft snowflakes. On the left, standing on the floor, a chubby rounded clay Christmas tree (center x≈312px, about 390px wide, top near y≈370) with small glossy red, blue and gold bulbs and a soft warm glow around them. Keep the upper wall band from x 0 to 1340 mostly plain (small wall items are added later). Keep the floor below y≈920 plain and empty (desks and characters are added later). Warm cozy light inside, cool blue light from the window. Match the layout guide image. |
| 2 | `desk.png` | 640×360 | transparent | A single small rounded clay office desk in warm brown, seen from the front, wide rounded top slab (about 620px wide) on two short stubby legs, with a chunky rounded dark gray clay computer monitor standing on it slightly right of center. Monitor screen is a smooth glowing mint green with no content. Nothing else on the desk. Bottom of the legs touches the bottom edge minus 8px padding. |

### 5.2 Character bodies (256×384, transparent) — see §4 for the shared character description and alignment
Use this sentence in each prompt: *"A cute original chibi clay office worker, 2.5 heads tall, big round head, short brown
hair, small dark dot eyes, pink cheek blush, plain light-gray knit sweater, stubby arms, short legs, dark brown boots,
no hat, no scarf, full body, centered."* then add the pose:

| # | File | Pose |
|---|---|---|
| 3 | `agent-seated.png` | Sitting upright on an invisible stool, hands resting on knees, relaxed calm face. (This is the idle pose.) |
| 4 | `agent-working.png` | Leaning forward about 7°, legs wider apart in a small hop mid-step, both hands raised in front as if typing on a keyboard, focused face. Must be clearly different from seated in silhouette alone. |
| 5 | `agent-celebrate.png` | Both arms raised high in a V, small jump, happy closed-eye smile. |
| 6 | `agent-blocked.png` | Slumped: shoulders dropped, head drooped forward and lower, arms hanging, small sad face. Silhouette clearly hunched. |
| 7 | `agent-waiting.png` | Standing, one hand raised high as if asking a question, other arm down, patient face. |

### 5.3 Character layers (transparent)
| # | File | Size | Prompt (after the prefix) |
|---|---|---|---|
| 8 | `scarf.png` | 256×384 | Only a chunky knitted clay scarf wrapped around an invisible neck with one short tail hanging on the right, plain white clay, positioned where a neck would be at about y≈215 on a 256×384 canvas. Nothing else. |
| 9 | `hat-santa.png` | 256×256 | Only a soft red clay Santa hat with a fluffy white clay brim and white pom-pom flopping to the right, sized for a round head about 110px wide, brim at the vertical center. Nothing else. |
| 10 | `hat-elf.png` | 256×256 | Only a green clay elf hat with a gold-yellow brim and a small gold bell at the tip, tip curling right, same head size. Nothing else. |
| 11 | `hat-earmuffs.png` | 256×256 | Only a pair of fluffy pale blue clay earmuffs on a thin gray headband, sized to sit on a round head about 110px wide. Nothing else. |
| 12 | `hat-beanie.png` | 256×256 | Only a coral-pink clay knit beanie with a folded cuff and a small pom-pom on top, same head size. Nothing else. |
| 13 | `ornament-sun.png` | 96×96 | Only a tiny glossy gold clay sun charm with rounded rays. Nothing else. |
| 14 | `ornament-leaf.png` | 96×96 | Only a tiny glossy green clay leaf charm. Nothing else. |
| 15 | `ornament-moon.png` | 96×96 | Only a tiny glossy silver clay crescent moon charm. Nothing else. |
| 16 | `ornament-star.png` | 96×96 | Only a tiny glossy warm-white clay star charm with rounded points. Nothing else. |

### 5.4 Rule props (192×192, transparent) — small objects that hang on the wall
Draw each in its **healthy, cheerful** state; code fades them as they rot. Keep each object about 130px wide, centered.

| # | File | Meaning | Prompt (after the prefix) |
|---|---|---|---|
| 17 | `prop-scroll.png` | a written rule | Only a small rolled parchment scroll in cream and tan clay, partly unrolled, hanging flat against a wall, a few soft embossed lines suggesting writing (no readable letters), wooden clay rod ends. |
| 18 | `prop-board.png` | an agent profile | Only a small rounded clay ID-card pinboard: a blue clay frame holding a cream card with a tiny round portrait blob and a few soft embossed lines (no readable text), two gold pins at the top corners. |
| 19 | `prop-clock.png` | a hook (automation trigger) | Only a small rounded red clay wind-up desk clock with a cream face and simple hands, and a visible **fish-hook-shaped key / handle curling out of its side**, slightly loose spring. The hook shape must be obvious. |

### 5.5 Ghost bits (transparent)
| # | File | Size | Prompt (after the prefix) |
|---|---|---|---|
| 20 | `mini-ghost.png` | 128×128 | Only a tiny cute round white clay ghost with a wavy bottom edge, two small dark dot eyes, slightly worried look, floating. |
| 21 | `silhouette.png` | 240×560 | Only a very tall, thin, faceless figure made of matte pure-black clay, long arms hanging, slightly hunched, with **two small glowing red dot eyes** near the top. Pure black body (no gray shading, no rim light), red eyes only. This is the only creepy asset; code reveals it through cracks. |

Total: **21 images**.

---

## 6. Order and gate
1. **Gate batch (stop after this and hand back):** `bg-room.png`, `agent-seated.png`, `hat-santa.png`, `scarf.png`.
   We composite these into the real app and a human approves the look before anything else is made.
2. After approval: the other 4 poses (generate them using `agent-seated.png` as the image reference so the face and
   proportions match), then the remaining hats/ornaments, then props, desk and ghost bits.
3. For every image after the first, attach the already-approved images as references and say
   "match the exact clay material, lighting direction and camera of the reference".

## 7. Checks before you hand an image back
- Light comes from the upper left; highlights on the upper-left of forms.
- No outlines, no text, no logo, no brand, no franchise look-alike.
- Transparent (or flat `#FF00FF`) background on every asset except `bg-room.png`; no ground shadow on transparent assets.
- Exact file name and size; subject not touching the edges.
- Character bodies: same head size and face as `agent-seated.png`; sweater light gray; no hat, no scarf.

## 8. Delivery
Put files in `docs/design/assets/raw/` (or send them back in a zip with the same names), plus a filled-in
`docs/design/assets/MANIFEST.md` row per image: tool and model name, date, the exact prompt you used, and any notes.

## 9. Licensing (must hold for every image)
The project is a public MIT-licensed GitHub repository submitted to a hackathon. Only use a generator whose terms
let the user own or freely use outputs, including commercially and in open-source repositories. Record the tool name and
model in the manifest. Do not upload anyone else's artwork as a style reference; only the attached reference images.
