# Field study — are `.kiro` rules really left behind?

## Pilot (2026-11-27, before any product code — git dates only)
- Corpus: **1,292** public, non-fork GitHub repos containing `.kiro/steering`, `.kiro/specs/*/tasks.md`, `.kiro/hooks` or `.kiro/agents` (GitHub code search, 2026-11-27) → `corpus-2026-11-27.txt`
- Random sample of 150 → `pilot-sample.txt`, measured with `scripts/field-study-drift.sh` → `pilot-drift.tsv`
- Of the **40 repos still being worked on** (a commit in the last 30 days), **21 (53%)** kept committing code for 14+ days after their last `.kiro` change, and **16 (40%)** for 30+ days.
- **Rules that look alive but no longer run** (same 150 repos, file format only):
  - 67 repos have `.kiro/hooks/`; **55 (82%)** contain pre-1.0 `.kiro.hook` files, which Kiro IDE 1.0 asks you to migrate. Among the 40 active repos: 15 have hooks, **6 have only pre-1.0 hooks**.
  - 24 repos have agent JSON profiles; **17 (71%)** have a profile with pre-V3 `toolsSettings`/`allowedTools` and no `permissions`. Kiro CLI 3.6.2 rewrites such profiles to V3 on first load but leaves the old blocks in place, where later edits have no effect (measured 2026-11-28). Among the 40 active repos: 9 have agents, **5** have such a profile.
  - Counts include hooks that are switched off; the scanner excludes those (`enabled: false`, `userTriggered`), so the main study's numbers will be lower or equal.
- The git-date drift is a proxy, not proof that a rule is wrong. The scanner (built by Kiro agents) answers that question in the main study.

## Main study (G2, after `ghost-scanner` is done)
```bash
scripts/field-study.sh docs/field-study/pilot-sample.txt   # → RESULTS.md, results.json
```
The write-up and video quote only aggregates, never single repos. Clones are kept outside the repo (`$TMPDIR/sk-field`).
