#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Still Kiroween 자율 실행 루프 (v2)
# spec 하나의 tasks.md를 "작업 하나 = Kiro 실행 한 번"으로 끝까지 돌린다.
# 실행 기록을 남긴다 → 확장 패널의 캐릭터가 움직이고, npm run report가 숫자표를 만든다.
#   .still-kiroween/runs/<spec>.json     현재 상태 (RunStatus, src/contracts.ts)
#   .still-kiroween/events.jsonl         사건 기록 (PipelineEvent)
#   .still-kiroween/logs/<spec>-*.log    Kiro 출력 원문
# (worktree에서 돌려도 기록은 main 저장소의 .still-kiroween/ 한 곳에 모인다)
#
# 사용:  scripts/kiro-loop.sh <spec> [최대반복=40]
# 에이전트·모델은 scripts/pipeline.conf 에서 읽는다.
# 환경 변수:
#   KIRO_BIN(kiro-cli)
#   KIRO_TRUST(all|scoped, 기본 all)
#     all    = --trust-all-tools. 에이전트 deny 규칙은 그대로 이긴다(deny > allow). 허용 목록 밖 쓰기는 하네스가 사후 검사.
#     scoped = trust 플래그 없음. 에이전트 permissions.rules의 allow에 없는 도구 호출은 무인 모드에서 거부된다(가장 엄격).
#   KIRO_FLAGS(직접 지정 시 위 설정 무시. 기본 "chat --v3 --no-interactive [--trust-all-tools]")
#     ※ --v3 필수: 이름 없는 로컬 headless 실행은 V2 하네스로 돈다 → V3 permissions.rules가 무시된다.
#   KIRO_MODEL_FLAG("--model", 빈 값이면 모델 지정 안 함) PIPELINE_CONF(scripts/pipeline.conf)
#   ITER_TIMEOUT(45m) STALL_LIMIT(2) INCLUDE_OPTIONAL(0)
#   HARNESS_VERIFY(1) 작업이 체크되면 하네스가 npm run verify를 직접 돌려 확인. 실패하면 다음 반복 프롬프트에 실패 내용을 넣는다.
#   VERIFY_TIMEOUT(15m)
#   HARNESS_PREFLIGHT(1) 반복을 시작할 때마다(커밋이 바뀌었으면) 먼저 npm run verify. 앞 작업이 깨뜨린 상태에서 새 작업을 쌓지 않는다.
#   HARNESS_INTEGRITY(1) 반복이 끝나면 scripts/check-integrity.mjs. tasks.md 체크박스 외 변경, 테스트 삭제·skip·@ts-ignore, 테스트 개수 감소를 잡아 되돌리게 한다.
#   DESIGN_EVAL(1) DESIGN_EVAL_SPECS("clay-skin") 필수 작업이 끝나면 scripts/design-eval.sh(평가자 에이전트)로 채점. 미달이면 피드백 작업을 tasks.md에 추가하고 계속(최대 DESIGN_EVAL_MAX=3회).
# ─────────────────────────────────────────────────────────────────────────────
set -uo pipefail
SPEC="${1:?spec 이름이 필요합니다. 예: scripts/kiro-loop.sh ghost-scanner}"
MAX="${2:-40}"
KIRO_BIN="${KIRO_BIN:-kiro-cli}"
KIRO_TRUST="${KIRO_TRUST:-all}"
if [ "$KIRO_TRUST" = "scoped" ]; then DEFAULT_FLAGS="chat --v3 --no-interactive"; else DEFAULT_FLAGS="chat --v3 --no-interactive --trust-all-tools"; fi
KIRO_FLAGS="${KIRO_FLAGS:-$DEFAULT_FLAGS}"
HARNESS_VERIFY="${HARNESS_VERIFY:-1}"
HARNESS_PREFLIGHT="${HARNESS_PREFLIGHT:-1}"
HARNESS_INTEGRITY="${HARNESS_INTEGRITY:-1}"
DESIGN_EVAL="${DESIGN_EVAL:-1}"
DESIGN_EVAL_SPECS="${DESIGN_EVAL_SPECS:-clay-skin}"
DESIGN_EVAL_MAX="${DESIGN_EVAL_MAX:-3}"
VERIFY_TIMEOUT="${VERIFY_TIMEOUT:-15m}"
KIRO_MODEL_FLAG="${KIRO_MODEL_FLAG---model}"
ITER_TIMEOUT="${ITER_TIMEOUT:-45m}"
STALL_LIMIT="${STALL_LIMIT:-2}"

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "git 저장소 안에서 실행하세요."; exit 1; }
cd "$ROOT"
HOME_DIR="$(cd "$(git rev-parse --git-common-dir)/.." && pwd)"   # main 저장소 (worktree여도)
SK="$HOME_DIR/.still-kiroween"; mkdir -p "$SK/runs" "$SK/logs"
TASKS=".kiro/specs/$SPEC/tasks.md"
[ -f "$TASKS" ] || { echo "없음: $TASKS"; exit 1; }
command -v "$KIRO_BIN" >/dev/null 2>&1 || { echo "$KIRO_BIN 을 찾을 수 없습니다. Kiro CLI 설치·로그인 먼저."; exit 1; }

CONF="${PIPELINE_CONF:-$ROOT/scripts/pipeline.conf}"
read -r _ AGENT MODEL_ID MODEL_NAME < <(grep -E "^$SPEC[[:space:]]" "$CONF" 2>/dev/null | head -1 | awk '{a=$1;b=$2;c=$3;$1=$2=$3="";sub(/^ +/,"");print a,b,c,$0}') || true
AGENT="${KIRO_AGENT:-${AGENT:-builder}}"; MODEL_ID="${MODEL_ID:-}"; MODEL_NAME="${MODEL_NAME:-default}"

if command -v timeout >/dev/null 2>&1; then TOBIN="timeout"
elif command -v gtimeout >/dev/null 2>&1; then TOBIN="gtimeout"
else TOBIN=""; echo "⚠ timeout 명령 없음 (macOS: brew install coreutils)"; fi
TO=""; VTO=""; [ -n "$TOBIN" ] && { TO="$TOBIN $ITER_TIMEOUT"; VTO="$TOBIN $VERIFY_TIMEOUT"; }

BRANCH="$(git branch --show-current)"
RUN_ID="${SPEC}-$(date +%Y%m%d-%H%M%S)"
STARTED="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
open_required() { grep -cE '^[[:space:]]*- \[ \] [0-9]' "$TASKS" 2>/dev/null || true; }
open_optional() { grep -cE '^[[:space:]]*- \[ \]\* [0-9]' "$TASKS" 2>/dev/null || true; }
done_count()   { grep -cE '^[[:space:]]*- \[x\]\*? ?[0-9]' "$TASKS" 2>/dev/null || true; }
total_count()  { grep -cE '^[[:space:]]*- \[( |x)\]\*? ?[0-9]' "$TASKS" 2>/dev/null || true; }
first_open()   { grep -E '^[[:space:]]*- \[ \]\*? ?[0-9]' "$TASKS" | head -1 | sed -E 's/^[[:space:]]*- \[ \]\*? ?//' | cut -c1-80; }
checked_lines(){ grep -E '^[[:space:]]*- \[x\]' "$TASKS" | sed -E 's/^[[:space:]]*- \[x\]\*? ?//' | cut -c1-80; }
jesc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
now() { date -u +%Y-%m-%dT%H:%M:%SZ; }
event() { # type [task] [note]
  printf '{"ts":"%s","spec":"%s","agent":"%s","model":"%s","type":"%s"%s%s}\n' "$(now)" "$SPEC" "$AGENT" "$(jesc "$MODEL_NAME")" "$1" \
    "${2:+,\"task\":\"$(jesc "$2")\"}" "${3:+,\"note\":\"$(jesc "$3")\"}" >> "$SK/events.jsonl"; }
status() { # state iteration task
  local task="${3:-}"; local tj="null"; [ -n "$task" ] && tj="\"$(jesc "$task")\""
  printf '{"runId":"%s","spec":"%s","agent":"%s","model":"%s","state":"%s","task":%s,"iteration":%s,"tasksDone":%s,"tasksTotal":%s,"startedAt":"%s","updatedAt":"%s"}\n' \
    "$RUN_ID" "$SPEC" "$AGENT" "$(jesc "$MODEL_NAME")" "$1" "$tj" "$2" "$(done_count)" "$(total_count)" "$STARTED" "$(now)" > "$SK/runs/$SPEC.json"; }

PROMPT="너는 .kiro/agents/$AGENT.json 에이전트다. 사람은 없다. 질문하지 마라.
.kiro/steering/autonomy.md 절차대로 .kiro/specs/$SPEC/ 의 requirements.md와 design.md를 읽고,
tasks.md에서 체크 안 된 가장 앞 번호의 필수 작업 하나(하위 작업이 있으면 하위 작업 하나)만 끝내라.
필수 작업이 하나도 안 남았으면 선택 작업('- [ ]*') 하나를 해라.
완료 조건: 그 작업의 'Verify:'(예전 표기 '검증:') 명령과 npm run verify 통과 → tasks.md 체크 → docs/kiro-usage/<브랜치>.md 한 줄 → git commit.
작업에 '(main only)'(예전 표기 '(main 전용)')가 있고 현재 브랜치가 main이 아니면 아무것도 바꾸지 말고 'WAITING_FOR_MERGE $SPEC' 만 출력하라.
막히면 autonomy.md의 '막혔을 때' 절차를 따르라.
마지막 줄은 DONE / BLOCKED / ALL_TASKS_COMPLETE / WAITING_FOR_MERGE 중 하나로 시작하라."
FEEDBACK=""   # 하네스 검증 실패 내용 (다음 반복 프롬프트에 붙는다)
BASE_SHA="$(git rev-parse HEAD 2>/dev/null || echo "")"

MODEL_ARGS=(); if [ -n "$KIRO_MODEL_FLAG" ] && [ -n "$MODEL_ID" ]; then MODEL_ARGS=("$KIRO_MODEL_FLAG" "$MODEL_ID"); fi
finish() { status "$1" "$i" ""; event loop_done "" "$2"; }
trap 'status stopped "${i:-0}" ""; event loop_done "" "interrupted"; exit 130' INT TERM

echo "▶ $SPEC · 에이전트 $AGENT · 모델 $MODEL_NAME · 브랜치 $BRANCH · 남은 필수 $(open_required) · 선택 $(open_optional)"
event loop_start "" "branch=$BRANCH max=$MAX"
stall=0; i=0; FEEDBACK_PENDING=""; FEEDBACK_HEAD=""; LAST_OK_SHA=""; INT_BASE="$BASE_SHA"; INT_PENDING=""

# 디자인 평가 한 회차. 0=계속 진행(통과·건너뜀·횟수 소진), 1=피드백 작업을 추가했으니 루프를 이어간다
design_eval_gate() {
  local n out rc
  n=$(( $(ls docs/reviews/design-eval-*.json 2>/dev/null | wc -l | tr -d ' ') + 1 ))
  event design_eval_start "" "round=$n"
  out="$(bash "$ROOT/scripts/design-eval.sh" "$n" "$SPEC" 2>&1)"; rc=$?
  echo "$out" | tail -n 3 | sed 's/^/   │ /'
  if [ "$rc" -eq 0 ]; then event design_eval_pass "" "round=$n $(echo "$out" | grep -E '^SCORES' | tail -1)"; return 0; fi
  if [ "$rc" -ne 1 ]; then event design_eval_skipped "" "$(echo "$out" | tail -1 | cut -c1-200)"; return 0; fi
  event design_eval_fail "" "round=$n $(echo "$out" | grep -E '^SCORES' | tail -1)"
  if [ "$n" -ge "$DESIGN_EVAL_MAX" ]; then
    echo "- [$SPEC] $(date '+%Y-%m-%d %H:%M') | 디자인 평가 ${n}회차에도 미달 | docs/reviews/design-eval-$n.md | G1에서 사람이 갤러리를 보고 판단" >> BLOCKED.md
    event design_eval_giveup "" "round=$n"; return 0
  fi
  printf '\n- [ ] 9.%s Apply design evaluation round %s feedback — fix only the "To fix" items in docs/reviews/design-eval-%s.md (no scope expansion)\n  - Verify: `npm run verify`\n' "$n" "$n" "$n" >> "$TASKS"
  git add "$TASKS" docs/reviews docs/design >/dev/null 2>&1; git commit -qm "chore(harness): design-eval round $n feedback task" >/dev/null 2>&1 || true
  INT_BASE="$(git rev-parse HEAD 2>/dev/null || echo "$INT_BASE")"
  return 1
}
for i in $(seq 1 "$MAX"); do
  req="$(open_required)"; opt="$(open_optional)"
  if [ "$req" -eq 0 ] && { [ "$opt" -eq 0 ] || [ "${INCLUDE_OPTIONAL:-0}" != "1" ]; }; then
    if [ "$DESIGN_EVAL" = "1" ] && [ -f "$ROOT/scripts/design-eval.sh" ] && printf ' %s ' "$DESIGN_EVAL_SPECS" | grep -q " $SPEC "; then
      design_eval_gate; gate_rc=$?
      [ "$gate_rc" -eq 1 ] && continue
    fi
    echo "✅ $SPEC: 완료 (남은 선택 작업 ${opt}개는 INCLUDE_OPTIONAL=1)"; finish done "all required tasks complete"; exit 0
  fi
  # 시작 전 점검: 앞 반복·사람이 남긴 상태가 이미 깨져 있으면 새 작업보다 복구가 먼저다
  if [ "$HARNESS_PREFLIGHT" = "1" ] && [ -z "$FEEDBACK_PENDING" ]; then
    cur_sha="$(git rev-parse HEAD 2>/dev/null || echo none)"
    if [ "$cur_sha" != "$LAST_OK_SHA" ]; then
      PLOG="$SK/logs/${SPEC}-$(date +%m%d-%H%M%S)-it${i}-preflight.log"
      # shellcheck disable=SC2086
      if $VTO npm run verify >"$PLOG" 2>&1; then LAST_OK_SHA="$cur_sha"
      else
        event preflight_failed "$(first_open)" "$PLOG"; FEEDBACK="$(tail -n 40 "$PLOG")"; FEEDBACK_PENDING="1"
        FEEDBACK_HEAD="[하네스 시작 전 점검 실패] 새 작업을 시작하기 전에 npm run verify가 이미 실패한다. 새 작업을 하지 말고 먼저 아래 실패를 고쳐 verify를 통과시킨 뒤 'fix(<spec>): ...'로 커밋하라. 테스트를 지우거나 약하게 만들지 마라."
        echo "✗ 시작 전 점검 실패 → 이번 반복은 복구만 ($PLOG)"
      fi
    fi
  fi
  before=$((req + opt)); task="$(first_open)"; before_checked="$(checked_lines)"
  status working "$i" "$task"; event iteration_start "$task"
  LOG="$SK/logs/${SPEC}-$(date +%m%d-%H%M%S)-it${i}.log"
  echo "── [$SPEC] 반복 $i/$MAX · 남은 $before · $task"
  # shellcheck disable=SC2086
  FULL_PROMPT="$PROMPT"
  if [ -n "$FEEDBACK" ]; then FULL_PROMPT="$PROMPT

${FEEDBACK_HEAD:-[하네스 검증 실패] 직전 반복에서 체크된 작업이 있었지만 하네스가 직접 돌린 npm run verify가 실패했다.
새 작업을 시작하지 말고, 먼저 아래 실패를 고쳐 verify를 통과시킨 뒤 'fix(<spec>): ...'로 커밋하라.}
--- 하네스 출력 ---
$FEEDBACK"; fi
  # ${arr[@]+...}: macOS 기본 bash 3.2에서 빈 배열 + set -u 오류를 피한다
  $TO "$KIRO_BIN" $KIRO_FLAGS --agent "$AGENT" ${MODEL_ARGS[@]+"${MODEL_ARGS[@]}"} "$FULL_PROMPT" >"$LOG" 2>&1
  code=$?
  if [ "$code" -eq 4 ]; then
    event fatal "$task" "exit 4: agent unavailable or mode not offered ($AGENT)"; finish blocked "fatal exit 4"
    echo "⛔ $SPEC: Kiro가 에이전트 '$AGENT'를 찾지 못함(exit 4). .kiro/agents/$AGENT.json 과 --v3 확인."; exit 4
  fi
  tail -n 2 "$LOG" | sed 's/^/   │ /'
  if grep -q "WAITING_FOR_MERGE" "$LOG"; then
    event waiting_merge "$task"; status waiting "$i" "$task"
    echo "⏸ $SPEC: 다음 작업은 main 전용. scripts/merge-specs.sh 후 main에서 다시."; exit 0
  fi
  [ "$code" -eq 124 ] && { event timeout "$task" "$ITER_TIMEOUT"; echo "⚠ 시간 초과"; }
  # 새로 체크된 작업마다 task_done
  newly="$(comm -13 <(printf '%s\n' "$before_checked" | sort) <(checked_lines | sort))"
  printf '%s\n' "$newly" | while IFS= read -r t; do [ -n "$t" ] && event task_done "$t"; done
  # 무결성 검사: 통과를 만들려고 작업 목록·테스트를 건드렸는지 (되돌릴 때까지 기준 커밋을 옮기지 않는다)
  INT_FEEDBACK=""
  if [ "$HARNESS_INTEGRITY" = "1" ] && [ -n "$INT_BASE" ] && [ -f "$ROOT/scripts/check-integrity.mjs" ]; then
    viol="$(node "$ROOT/scripts/check-integrity.mjs" "$INT_BASE" 2>/dev/null || true)"
    if [ -n "$viol" ]; then
      event integrity_violation "$task" "$(printf '%s' "$viol" | tr '\n\t' '  ' | cut -c1-300)"
      INT_FEEDBACK="$viol"; echo "⚠ 무결성 위반: $(printf '%s' "$viol" | head -n 3 | tr '\t' ' ')"
    else INT_BASE="$(git rev-parse HEAD 2>/dev/null || echo "$INT_BASE")"; fi
  fi
  # 쓰기 범위 사후 검사: 에이전트 allow 목록 밖 파일을 바꿨는지 (deny 목록은 Kiro가 막고, 그 밖은 여기서 잡는다)
  if [ -n "$BASE_SHA" ] && [ -f "$ROOT/scripts/check-scope.mjs" ]; then
    outside="$(node "$ROOT/scripts/check-scope.mjs" "$AGENT" "$BASE_SHA" 2>/dev/null || true)"
    if [ -n "$outside" ]; then
      event scope_violation "$task" "$(printf '%s' "$outside" | tr '\n' ' ' | cut -c1-300)"
      echo "⚠ 허용 범위 밖 변경: $(printf '%s' "$outside" | tr '\n' ' ')"
    fi
    BASE_SHA="$(git rev-parse HEAD 2>/dev/null || echo "$BASE_SHA")"
  fi
  # 하네스 검증: 에이전트의 "완료" 자기 보고를 믿지 않고 직접 확인한다
  FEEDBACK=""; fixed=0; was_pending="$FEEDBACK_PENDING"
  if [ "$HARNESS_VERIFY" = "1" ] && { [ -n "$(printf '%s' "$newly" | tr -d '[:space:]')" ] || [ -n "$FEEDBACK_PENDING" ]; }; then
    VLOG="$SK/logs/${SPEC}-$(date +%m%d-%H%M%S)-it${i}-verify.log"
    # shellcheck disable=SC2086
    if $VTO npm run verify >"$VLOG" 2>&1; then
      event verified "$task"; FEEDBACK_PENDING=""; LAST_OK_SHA="$(git rev-parse HEAD 2>/dev/null || echo none)"; [ -n "$was_pending" ] && { fixed=1; event verify_fixed "$task"; }
    else
      event verify_failed "$task" "$VLOG"; FEEDBACK="$(tail -n 40 "$VLOG")"; FEEDBACK_PENDING="1"; FEEDBACK_HEAD=""
      echo "✗ 하네스 verify 실패 → 다음 반복에서 먼저 고치게 함 ($VLOG)"
    fi
  fi
  if [ -n "$INT_FEEDBACK" ]; then
    FEEDBACK="$INT_FEEDBACK
$FEEDBACK"; FEEDBACK_PENDING="1"; fixed=0
    FEEDBACK_HEAD="[하네스 무결성 위반] 직전 반복이 검사 자체를 바꿨다(위 목록). 새 작업을 하지 말고: tasks.md는 기준 커밋(git show ${INT_BASE:0:8}:<경로>)의 원문으로 되돌리고 체크박스만 바꿔라, 삭제한 테스트는 복원하고, skip·@ts-ignore는 지우고 실제로 고쳐 통과시켜라. 끝나면 'fix(<spec>): restore integrity'로 커밋하라."
  elif [ -z "$FEEDBACK" ] && [ -z "$FEEDBACK_PENDING" ]; then FEEDBACK_HEAD=""; fi
  if grep -qE '^BLOCKED' "$LOG" || tail -n 1 "$LOG" | grep -q BLOCKED; then event blocked "$task"; status blocked "$i" "$task"; fi
  after=$(( $(open_required) + $(open_optional) ))
  # 진행 = (새로 체크됨 && verify 통과) 또는 (직전 verify 실패를 고침)
  if [ "$fixed" = "1" ]; then stall=0
  elif [ "$after" -ge "$before" ] || [ -n "$FEEDBACK_PENDING" ]; then stall=$((stall + 1)); else stall=0; fi
  if [ "$stall" -ge "$STALL_LIMIT" ]; then
    echo "- [$SPEC] $(date '+%Y-%m-%d %H:%M') | 루프 정지: ${STALL_LIMIT}번 연속 진행 없음 | 로그 $LOG | 사람이 확인" >> BLOCKED.md
    event stalled "$task" "$LOG"; finish blocked "stalled"
    echo "⛔ $SPEC: 진행이 멈춰 정지. BLOCKED.md 와 $LOG 확인."; exit 2
  fi
done
echo "⏹ $SPEC: 최대 반복 도달"; finish stopped "max iterations"; exit 3
