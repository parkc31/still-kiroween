#!/usr/bin/env bash
# spec 3개를 병렬로 돌리기 위한 git worktree 생성.
# 결과: ../<저장소이름>-wt/<spec> 각각 spec/<spec> 브랜치 (spec 목록은 scripts/pipeline.conf)
# 사용: scripts/worktrees.sh            (만들기)
#       scripts/worktrees.sh --remove   (정리)
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
BASE="${ROOT}-wt"
SPECS=($(grep -vE "^[[:space:]]*(#|$)" "$(git rev-parse --show-toplevel)/scripts/pipeline.conf" | awk "{print \$1}"))

if [ "${1:-}" = "--remove" ]; then
  for s in "${SPECS[@]}"; do git worktree remove --force "$BASE/$s" 2>/dev/null && echo "removed $s" || true; done
  git worktree prune; exit 0
fi

[ -z "$(git status --porcelain)" ] || { echo "커밋 안 된 변경이 있습니다. 먼저 커밋하세요."; exit 1; }
mkdir -p "$BASE"
for s in "${SPECS[@]}"; do
  if [ -d "$BASE/$s" ]; then echo "이미 있음: $BASE/$s"; continue; fi
  if git show-ref --verify --quiet "refs/heads/spec/$s"; then git worktree add "$BASE/$s" "spec/$s"
  else git worktree add -b "spec/$s" "$BASE/$s"; fi
  (cd "$BASE/$s" && npm ci --no-audit --no-fund --silent)
  echo "✔ $s → $BASE/$s (브랜치 spec/$s)"
done
echo
echo "다음: scripts/run-parallel.sh (spec ${#SPECS[@]}개 동시) 또는 각 폴더에서 scripts/kiro-loop.sh <spec>"
