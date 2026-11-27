#!/usr/bin/env bash
# 병렬로 끝난 spec 브랜치를 main에 합치고 검증한다. 충돌 나면 멈춘다.
# 사용: (main 브랜치에서) scripts/merge-specs.sh
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
[ "$(git branch --show-current)" = "main" ] || { echo "main 브랜치에서 실행하세요."; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "커밋 안 된 변경이 있습니다."; exit 1; }
SPECS=($(grep -vE "^[[:space:]]*(#|$)" scripts/pipeline.conf | awk '{print $1}'))
for s in "${SPECS[@]}"; do
  if git show-ref --verify --quiet "refs/heads/spec/$s"; then
    echo "▶ merge spec/$s"
    git merge --no-ff --no-edit "spec/$s" || { echo "⛔ 충돌: 직접 해결 후 git commit, 다시 실행"; exit 1; }
  fi
done
npm ci --no-audit --no-fund --silent
npm run verify
scripts/human.sh "spec 브랜치 머지 (merge-specs.sh)" >/dev/null
echo "✅ 머지와 검증 완료. 이제 main에서 main 전용 작업: scripts/kiro-loop.sh haunted-panel ; scripts/kiro-loop.sh kiro-extension"
