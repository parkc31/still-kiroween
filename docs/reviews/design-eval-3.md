# Design evaluation round 3 — failed (pass mark 4)

Scores: depth 4 · craft 3 · horror 4 · originality 3
Failed criteria: craft, originality

## To fix (fix only these; do not widen the scope)
1. **craft** · the seated / working / blocked pose tiles (all 4 characters) → the three poses have almost the same torso and legs, and only the arm positions and the ghost above the head differ. The round 2 issue is still there. Make working lean its torso and spread its legs, and make blocked visibly lower its head and shoulders, so they can be told apart by silhouette alone
2. **craft** · normal/spreading of the 3 room states, Luna (#3) and the desk and monitor behind → a monitor overlaps the right side of Luna's head, so the hat and the monitor's green screen look stuck together, and a desk crosses behind the torsos of Luna and Claude Opus, blurring the edge between the two characters. Lower the desks and monitors below the characters' head height, or move Luna's x position away from the monitor
3. **horror** · the spreading scene, healthy agents' protected areas and the silhouette → the protected character rectangles are cut out of the corrupted area as clean rectangles with hard edges, and the silhouette is drawn over Terra's body. Make the protected areas round or rounded masks that fit the character's body, and draw the silhouette only inside corrupted cells so it never comes out over an agent rectangle
4. **originality** · the clock prop → the body is still an ordinary red alarm clock, and the small loop on top and the curve on the side hardly read as "hook". Draw a broken hook-shaped handle or an unwound spring large (at least 1/3 of the clock's diameter) on one side of the body
5. **depth** · the scroll, board and clock in the rule prop tiles and the room scene → the props float on the wall with no drop shadow or AO on the wall below. The same issue has remained through round 3. Add a soft shadow with opacity 0.25~0.35 below and to the right of the scroll and board, and a wide dark ellipse under the clock

## Notes
- Done well (keep): in the room scene the characters are bigger and the model badges (GPT-5.6 Sol, Terra, Luna, Claude Opus) can be read. The round 2 in-room scale issue is solved / each character has a different hat shape and color, scarf, and item in hand (bead, key, tablet, glove), so they are told apart at once even at 470px wide / at the final stage, the Bayer dither, the 4-level bone palette and the accent red make a big drop from normal, and some badge letters are replaced
- Evaluator note: checked the full page and the 3 room states zoomed to device scale. In-room scale and badge readability are fixed, but the pose differences, the clock's hook meaning and the prop contact shadows are unchanged, and the desk overlap and protected-area edges now stand out. Individual gallery tiles were checked only at full-page screenshot level.
- Rubric: docs/design/RUBRIC.md · Evidence: docs/design/gallery-eval-3.png
