# 에이전트 자율 결정 기록 (append only)
형식: `- YYYY-MM-DD | <spec> <작업> | 결정 | 이유`
- 2026-12-02 | haunted-room 2 | Keep layout data internal to `src/scene/layout.ts` with up to six centered desks and eight fixed wall anchors; the shared contract has no layout shape, so this is the smallest reversible renderer-facing API.
- 2026-12-02 | haunted-room 3 | Expose one options object and count only dither/full cells in ratio | The spec leaves the renderer-facing API open; an options object is reversible and treats the warning fringe as a preview rather than haunted coverage.
- 2026-12-02 | haunted-room 4 | Accept one pre-resolved first possessed-head target per silhouette source and return a cell-aligned visibility mask | Layout already owns agent head positions; keeping possession lookup outside the pure geometry module makes the renderer integration small and reversible.
- 2026-12-02 | haunted-room 5 | Keep actor positions as deterministic desk-relative offsets and retain elapsed runner state in each actor | The shared contract has no actor-state type; this minimal renderer-facing API lets the later renderer place actors without coupling the state machine to layout.
