#!/usr/bin/env bash
# spec별 진행률, 막힌 것, 최근 커밋을 한눈에.
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
show() {
  local dir="$1" label="$2" only="${3:-}"
  for t in "$dir"/.kiro/specs/${only:-*}/tasks.md; do
    [ -f "$t" ] || continue
    local name; name="$(basename "$(dirname "$t")")"
    local done req opt
    done=$(grep -cE '^[[:space:]]*- \[x\]' "$t" || true)
    req=$(grep -cE '^[[:space:]]*- \[ \] [0-9]' "$t" || true)
    opt=$(grep -cE '^[[:space:]]*- \[ \]\* [0-9]' "$t" || true)
    printf "  %-14s %-14s 완료 %2s · 남은 필수 %2s · 선택 %2s\n" "$label" "$name" "$done" "$req" "$opt"
  done
}
echo "■ 진행률"
show "$ROOT" "main"
WT="${ROOT}-wt"
for d in "$WT"/*/; do [ -d "$d" ] && show "${d%/}" "wt" "$(basename "$d")"; done
echo; echo "■ BLOCKED"
for f in "$ROOT/BLOCKED.md" "$WT"/*/BLOCKED.md; do [ -f "$f" ] && { echo "  ($f)"; sed 's/^/    /' "$f"; }; done
echo; echo "■ 지금 도는 루프 (.still-kiroween/runs)"
HOME_DIR="$(cd "$(git -C "$ROOT" rev-parse --git-common-dir)/.." && pwd)"
for r in "$HOME_DIR"/.still-kiroween/runs/*.json; do [ -f "$r" ] && sed -E 's/.*"spec":"([^"]*)".*"model":"([^"]*)".*"state":"([^"]*)".*"task":("[^"]*"|null).*"tasksDone":([0-9]+),"tasksTotal":([0-9]+).*/  \1 · \2 · \3 · \5\/\6 · \4/' "$r"; done
echo; echo "■ 최근 커밋"
git -C "$ROOT" log --all --oneline -8 2>/dev/null | sed 's/^/  /'
