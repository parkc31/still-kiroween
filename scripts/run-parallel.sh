#!/usr/bin/env bash
# tmux 한 세션에 pipeline.conf의 spec 루프를 모두 나란히 띄운다. tmux 없으면 백그라운드 + 로그 파일.
# 사용: scripts/run-parallel.sh   (먼저 scripts/worktrees.sh)
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; BASE="${ROOT}-wt"
SPECS=($(grep -vE "^[[:space:]]*(#|$)" "$(git rev-parse --show-toplevel)/scripts/pipeline.conf" | awk "{print \$1}"))
for s in "${SPECS[@]}"; do [ -d "$BASE/$s" ] || { echo "없음: $BASE/$s — scripts/worktrees.sh 먼저"; exit 1; }; done

# tmux 서버가 이미 떠 있으면 이 셸의 환경 변수가 창으로 넘어가지 않는다 → 명시적으로 넘긴다
ENVS=""
for v in KIRO_BIN KIRO_TRUST KIRO_FLAGS KIRO_MODEL_FLAG PIPELINE_CONF ITER_TIMEOUT STALL_LIMIT INCLUDE_OPTIONAL HARNESS_VERIFY VERIFY_TIMEOUT; do
  eval "isset=\${$v+x}"
  [ -n "$isset" ] && ENVS="$ENVS $v=$(eval "printf '%q' \"\$$v\"")"
done
if command -v tmux >/dev/null 2>&1; then
  first=1
  for s in "${SPECS[@]}"; do
    cmd="env$ENVS scripts/kiro-loop.sh $s; read -p '끝. Enter'"
    if [ $first -eq 1 ]; then tmux new-session -d -s kiroween -c "$BASE/$s" "$cmd"; first=0
    else tmux split-window -t kiroween -c "$BASE/$s" "$cmd"; tmux select-layout -t kiroween tiled >/dev/null; fi
  done
  echo "tmux 세션 'kiroween' 시작 (${#SPECS[@]}개). 보기: tmux attach -t kiroween  (나오기: Ctrl-b d)"
else
  mkdir -p "$ROOT/logs"
  for s in "${SPECS[@]}"; do
    (cd "$BASE/$s" && nohup scripts/kiro-loop.sh "$s" > "$ROOT/logs/loop-$s.out" 2>&1 &)
    echo "백그라운드 시작: $s → logs/loop-$s.out"
  done
  echo "진행 확인: scripts/status.sh"
fi
