# Design — haunted-panel (spec C)

## Files (owned by spec C)
```
index.html                    # web demo entry (Vite)
src/main.ts                   # → only calls src/panel/boot.ts
src/panel/
├── boot.ts                   # mode detection (host/web), mount
├── engine.ts                 # ★ the only engine import point (before integration: fakes)
├── fakes.ts
├── state.ts                  # PanelState, reduce (pure)
├── derive.ts                 # sorting, metrics, wording (pure)
├── hostBridge.ts             # HostToPanel/PanelToHost adapter
├── webDemo.ts                # sample loading, rot playback, recorded-run player (pure + injected timer)
├── urlParams.ts
├── ui/{header,pipeline,ghosts,detail,demoControls}.ts   # state → HTML string
└── styles.css                # clay palette CSS variables (rounded corners, soft shadows)
src/samples/{index.ts, haunted-demo.json, christmas-ready.json, runs/*.jsonl}
tests/panel/*.test.ts, e2e/panel.spec.ts, README.md
```

## Making samples
- `haunted-demo.json` is not written by hand. Snapshot the demo git repository that the human made with `npm run demo-repo` using `node scripts/snapshot.mjs ../still-kiroween-demo src/samples/haunted-demo.json north-pole/gift-tracker --demo` (a main-only task). Before integration, `fakes.ts` uses a small fake snapshot of the same shape.
- Expected result (haunted-demo): 5 ghosts — code-style.md (dead-path→api-dev, and every agent because it is always), security-review.kiro.hook (legacy-hook, zombie), tester.json (legacy-agent (a): npm publish denied only in toolsSettings → scary, →tester), api-style.md (zero-match, wandering), lint-on-save.json (broken-hook, wandering). healthy: testing.md, design.md.
- `runs/demo.jsonl`: after the human runs the real pipeline, copy part of `.still-kiroween/events.jsonl` (a main-only task).

## Tests
- Reducer, derive, urlParams, webDemo and ui strings: unit tests (no DOM).
- property: rot offset increases monotonically, exorcise→undo restores.
- e2e is main-only.
