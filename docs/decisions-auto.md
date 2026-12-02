# 에이전트 자율 결정 기록 (append only)
형식: `- YYYY-MM-DD | <spec> <작업> | 결정 | 이유`
- 2026-12-02 | haunted-panel 2 | PanelState keeps immutable scan, runtime, rot, selection, and exorcism-history data; derivePanel receives HauntingAtFn as an argument | contracts define the data but not panel-local state or derived API, and this keeps state deterministic, testable, and decoupled from the fake engine.
- 2026-12-02 | haunted-panel 2 | Ghost rows sort Scary, Suspicious, Cute, then rule path; agent rows retain scan order | the task requires derived sorting but gives no ordering, so severity-first makes the urgent repair visible while preserving deterministic ties.
- 2026-12-02 | haunted-panel 5 | Let it rot targets the first spreading ghost to reach final stage; this matches the room-wide final-stage trigger and keeps the demo duration bounded.
