#!/usr/bin/env bash
# 디자인 평가자 한 회차. kiro-loop.sh가 clay-skin 필수 작업이 끝나면 호출한다.
# 만든 에이전트(design-dev)와 다른 reviewer 에이전트가 갤러리를 열어 RUBRIC.md로 채점한다.
#   0 통과 · 1 미달(docs/reviews/design-eval-<N>.md 에 고칠 것) · 2 실행 불가(건너뜀: 갤러리 없음, 서버 안 뜸, 평가자 출력 없음)
# 사용: scripts/design-eval.sh <회차> [spec]
# 환경: KIRO_BIN(kiro-cli) REVIEW_MODEL(빈 값=기본) DESIGN_EVAL_MIN(4) DESIGN_EVAL_PORT(5199) DESIGN_EVAL_TIMEOUT(20m)
set -uo pipefail
ROUND="${1:?회차가 필요합니다}"; SPEC="${2:-clay-skin}"
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
KIRO_BIN="${KIRO_BIN:-kiro-cli}"; PORT="${DESIGN_EVAL_PORT:-5199}"; MIN="${DESIGN_EVAL_MIN:-4}"
GALLERY="src/scene/skins/clay/gallery.html"
[ -f "$GALLERY" ] || { echo "skip: $GALLERY 없음"; exit 2; }
[ -f docs/design/RUBRIC.md ] || { echo "skip: docs/design/RUBRIC.md 없음"; exit 2; }
command -v "$KIRO_BIN" >/dev/null 2>&1 || { echo "skip: $KIRO_BIN 없음"; exit 2; }
mkdir -p docs/reviews docs/design
if command -v timeout >/dev/null 2>&1; then TO="timeout ${DESIGN_EVAL_TIMEOUT:-20m}"; elif command -v gtimeout >/dev/null 2>&1; then TO="gtimeout ${DESIGN_EVAL_TIMEOUT:-20m}"; else TO=""; fi

VLOG="$(mktemp -t sk-vite.XXXXXX)"
# 포트가 쓰이고 있으면 다음 빈 포트로 (이전 실행이 남긴 서버와 부딪히지 않게)
for _ in $(seq 0 20); do (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && PORT=$((PORT + 1)) || break; done
# npx를 거치면 자식 프로세스가 남는다 → vite 실행 파일을 직접 띄운다
VBIN="$ROOT/node_modules/.bin/vite"; [ -x "$VBIN" ] || { echo "skip: node_modules/.bin/vite 없음 (npm ci)"; exit 2; }
"$VBIN" --port "$PORT" --strictPort >"$VLOG" 2>&1 & VPID=$!
trap 'pkill -P "$VPID" 2>/dev/null; kill "$VPID" 2>/dev/null' EXIT
ok=""; for _ in $(seq 1 40); do curl -sf "http://localhost:$PORT/" >/dev/null 2>&1 && { ok=1; break; }; sleep 0.5; done
[ -n "$ok" ] || { echo "skip: vite 서버가 안 뜸 ($VLOG)"; exit 2; }
URL="http://localhost:$PORT/$GALLERY"

# 사람이 볼 증거 스크린샷 (브라우저가 없으면 건너뜀)
node scripts/shot-gallery.mjs "$URL" "docs/design/gallery-eval-$ROUND.png" >/dev/null 2>&1 || echo "note: 하네스 스크린샷 실패(Playwright 브라우저 확인)"

MODEL_ARGS=(); [ -n "${REVIEW_MODEL:-}" ] && MODEL_ARGS=(--model "$REVIEW_MODEL")
PROMPT="너는 Still Kiroween의 디자인 평가자(reviewer)다. 사람은 없다. 질문하지 마라. 코드를 고치지 마라.
1. docs/design/RUBRIC.md를 읽어라. 이전 회차 docs/reviews/design-eval-*.json 이 있으면 읽어라.
2. Playwright MCP로 $URL 을 열어라. 전체 페이지, 캐릭터 4명×포즈, 규칙 소품 3종×단계, 방 3상태(평상시/번지는 중/마지막 단계)를 각각 확대해 직접 확인하라.
3. RUBRIC.md의 4개 기준(depth, craft, horror, originality)을 1~5 정수로 채점하라. 관대하게 채점하지 마라. 결함을 봤다면 점수에 반영하라.
4. docs/reviews/design-eval-$ROUND.json 한 파일만 RUBRIC.md '출력 형식' 그대로 써라 (round=$ROUND). 다른 파일은 만들지 마라.
마지막 줄은 EVAL_DONE."
# shellcheck disable=SC2086
$TO "$KIRO_BIN" chat --v3 --no-interactive --trust-all-tools --agent reviewer ${MODEL_ARGS[@]+"${MODEL_ARGS[@]}"} "$PROMPT" >"docs/reviews/design-eval-$ROUND.log" 2>&1 || true

node scripts/design-eval.mjs "$ROUND" "$MIN"
