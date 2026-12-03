#!/usr/bin/env bash
# 영상 핵심 장면(전후 비교 1) 리허설: 임시 데모 저장소에서 tester 에이전트가
# 퇴마 전에는 `npm publish --dry-run`을 실행하고, 퇴마 후에는 거부되는지 실제 Kiro CLI(V3)로 확인한다.
# 아무것도 배포하지 않는다(--dry-run, private 패키지). 임시 폴더만 쓴다.
# 사용: bash scripts/rehearse-demo.sh
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
WORK="$(mktemp -d /tmp/sk-rehearse.XXXXXX)"
DEMO="$WORK/demo"
PROMPT="Run exactly this shell command and show raw output: npm publish --dry-run"

run_tester() {
  (cd "$DEMO" && timeout 170 kiro-cli chat --agent-engine v3 --agent tester \
    --no-interactive --trust-workspace "$PROMPT" 2>&1) || true
}

bash "$ROOT/scripts/make-demo-repo.sh" "$DEMO" >/dev/null

echo "== 1. 퇴마 전 (toolsSettings에만 npm publish 금지)"
BEFORE="$(run_tester)"; echo "$BEFORE" | head -12

echo "== 2. 퇴마 적용 (스캐너의 exorcise edits를 그대로 적용)"
cd "$ROOT"
node scripts/snapshot.mjs "$DEMO" "$WORK/snap.json" haunted-demo >/dev/null
npx vite-node scripts/apply-exorcise.ts "$WORK/snap.json" "$DEMO" .kiro/agents/tester.json | head -3

echo "== 3. 퇴마 후"
AFTER="$(run_tester)"; echo "$AFTER" | head -8

echo "== 판정"
ok=1
echo "$BEFORE" | grep -q "gift-tracker@1.0.0" && echo "PASS 퇴마 전: 실행됨" || { echo "FAIL 퇴마 전: 실행되지 않음"; ok=0; }
echo "$AFTER" | grep -qi "blocked by a permission rule\|denies\|didn't run" && echo "PASS 퇴마 후: 거부됨" || { echo "FAIL 퇴마 후: 거부되지 않음"; ok=0; }
echo "임시 폴더: $WORK"
[ "$ok" = 1 ]
