# Web design review

## Skill finish gate

| Check | Result | Rendered evidence |
| --- | --- | --- |
| First viewport communicates the product | Pass | `web-design-1440x900.png` opens with the exact product introduction, current ghost count, live room, and controls. |
| Visual hierarchy supports scanning | Pass | The room is the largest element; status and controls stay on its left-stage axis; guidance uses one narrow rail. |
| Typography fits containers | Pass | Avenir/system stacks wrap cleanly at 1024 and 390 widths; no heading or legend text overlaps. |
| Color has contrast and range | Pass | Ink, plum, parchment, pine, ember, and gold form distinct roles; `tests/panel/contrast.test.ts` enforces 4.5:1 text pairs. |
| Responsive dimensions remain stable | Pass | Playwright verifies an uncropped 8:5 canvas and visible controls at 1440x900, 1024x768, and 390x844. |
| Motion improves orientation | Pass | Only scene and state feedback animate; Playwright verifies the reduced-motion override. |
| Keyboard and semantics | Pass | Sample is a labeled select, actions are buttons, the install action is a link, and keyboard focus has a 3px ring. |
| Content states | Pass | Christmas ready covers empty state; selected and exorcised captures cover evidence and success; local bundled data has no loading, permission, or partial state. |

## Completion criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Introduction, web-demo context, install link, How to use, and five ghost types | Pass | E2E asserts every item and the prop legend. |
| Scene and controls visible without scrolling at desktop/tablet | Pass | E2E geometry passes at 1440x900 and 1024x768. |
| Canvas is not clipped | Pass | E2E checks viewport bounds and both CSS/backing 8:5 aspect ratios at all target sizes. |
| Existing interaction remains | Pass | E2E covers rot, canvas selection, second-click exorcism, Copy fix, empty sample, and the legacy sidebar URL. |
| Protected paths unchanged | Pass | `git diff --numstat -- src/scene src/contracts.ts src/extension` returns no lines. |

## Generic-design check

| Rejected pattern | Screenshot finding |
| --- | --- |
| Pill buttons everywhere | Controls are rectangular and role-specific; the sample uses a native select. |
| Glass bars | The page uses flat ink surfaces and hairline dividers with no blur or translucent floating chrome. |
| Meaningless gradients | Stage chrome is flat; color and texture remain inside the product's room artwork. |
| Emoji | No emoji appear in the web stage. |
| Same-size text list | Title, introduction, status, steps, codes, and notes have a clear type scale. |
| Center alignment everywhere | All page chrome is left aligned; only the canvas artwork centers inside its frame. |
| Cards inside cards | Guidance is one continuous rail divided by rules, not nested cards. |
| Fluorescent green CTA | Let it rot uses muted pine `#286044` with WCAG-tested parchment text. |
| Decorative badges | Web-demo and sample context are plain sentences, not badges. |
