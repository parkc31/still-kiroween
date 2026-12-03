# Field study — Still Kiroween on public repos (2026-12-03)

Repos scanned: **146** (random sample of public, non-fork GitHub repos with a `.kiro/` folder, found by code search on 2026-11-27).

| Finding | Repos | % |
|---|---|---|
| At least one ghost | **101** | **69%** |
| dead-path | 76 | 52% |
| legacy-hook | 39 | 27% |
| legacy-agent | 18 | 12% |
| zero-match | 9 | 6% |
| broken-hook | 2 | 1% |
| A ghost at the final stage today | 86 | 59% |

Method: `scripts/field-study.sh` clones each repo, builds a snapshot with `scripts/snapshot.mjs`, and runs the same `scan()` the extension uses. No AI calls. Repo names are kept in `results.json` only for reproducibility; the write-up reports aggregates.
