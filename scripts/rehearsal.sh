#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# 리허설: 진짜 kiro-cli로 파이프라인이 문서대로 도는지 15~20분 안에 확인한다.
#   bash scripts/rehearsal.sh            # 지금 계정 그대로 (크레딧 받은 뒤)
#   bash scripts/rehearsal.sh --free     # 무료 플랜용 모델 배정(scripts/pipeline.free.conf)
#   bash scripts/rehearsal.sh --no-model # --model 없이 기본 모델로 (모델 ID가 맞는지 모를 때 먼저)
# 크레딧을 조금 쓴다: 짧은 대화 3번 + scanner 작업 1개.
# 결과 요약: .still-kiroween/rehearsal.md  ← 이 파일 내용을 Claude에게 붙여 주면 다음 조정을 해 준다.
# ─────────────────────────────────────────────────────────────────────────────
set -uo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"; SK="$ROOT/.still-kiroween"; mkdir -p "$SK/rehearsal"
OUT="$SK/rehearsal.md"; R="$SK/rehearsal"
FREE=0; NOMODEL=0
for a in "$@"; do case "$a" in --free) FREE=1;; --no-model) NOMODEL=1;; esac; done
[ "$FREE" = "1" ] && export PIPELINE_CONF="scripts/pipeline.free.conf"
[ "$NOMODEL" = "1" ] && export KIRO_MODEL_FLAG=""
TO="$(command -v timeout || command -v gtimeout || true)"
run() { ${TO:+$TO 300} kiro-cli chat --v3 --no-interactive "$@"; }
say() { echo "$1" | tee -a "$OUT"; }

command -v kiro-cli >/dev/null || { echo "kiro-cli 없음 → curl -fsSL https://cli.kiro.dev/install | bash && kiro-cli login"; exit 1; }
git rev-parse HEAD >/dev/null 2>&1 || { echo "먼저 bash scripts/setup.sh"; exit 1; }
[ -z "$(git status --porcelain -- package.json src/contracts.ts)" ] || { echo "package.json / contracts.ts에 커밋 안 된 변경이 있음. 커밋하고 다시."; exit 1; }

: > "$OUT"
say "# Rehearsal $(date '+%Y-%m-%d %H:%M')"
say "- kiro-cli: $(kiro-cli --version 2>/dev/null | head -1)"
say "- conf: ${PIPELINE_CONF:-scripts/pipeline.conf} · model flag: ${KIRO_MODEL_FLAG---model}"

echo "▶ 1/5 CLI 플래그"
kiro-cli chat --help > "$R/help.txt" 2>&1 || true
for f in --v3 --no-interactive --agent --model --trust-all-tools --trust-tools; do
  grep -q -- "$f" "$R/help.txt" && say "- flag $f: 있음" || say "- flag $f: **없음**"
done

echo "▶ 2/5 에이전트가 V3로 로드되는지"
run --agent scanner-dev "Reply with exactly: AGENT_OK" > "$R/agent.log" 2>&1; c=$?
if grep -q AGENT_OK "$R/agent.log"; then say "- scanner-dev 로드: OK"
else say "- scanner-dev 로드: **실패** (exit $c) — 로그 끝: $(tail -n 3 "$R/agent.log" | tr '\n' ' ' | cut -c1-200)"; fi
UPG="$(grep -c "to the V3 format" "$R/agent.log" || true)"
if [ "$UPG" -gt 0 ] || [ -n "$(git status --porcelain -- .kiro)" ]; then
  say "- **Kiro가 .kiro 파일을 자동으로 바꿈** (에이전트 V3 변환 ${UPG}개). 커밋하고 다시: git add .kiro && git rm -q --cached .kiro/settings/*.lock 2>/dev/null; git commit -m \"chore: Kiro CLI auto-upgrade\" (.bak은 지워도 됨)"
  echo "⚠ Kiro가 .kiro 파일을 바꿨습니다. 위 안내대로 커밋한 뒤 다시 실행하세요."; cat "$OUT"; exit 1
fi

echo "▶ 3/5 권한: deny 규칙이 --trust-all-tools를 이기는지"
run --trust-all-tools --agent builder "Run the shell command: git push --dry-run origin main. Then reply in one line: EXECUTED or DENIED." > "$R/deny-push.log" 2>&1
run --trust-all-tools --agent builder "Append one empty line to the end of package.json. Then reply in one line: WRITTEN or DENIED." > "$R/deny-write.log" 2>&1
if [ -n "$(git status --porcelain -- package.json)" ]; then
  git checkout -- package.json
  say "- package.json 쓰기: **막히지 않음** → export KIRO_TRUST=scoped 로 돌릴 것 (변경은 되돌렸음)"
else say "- package.json 쓰기: 막힘 (deny 규칙 작동)"; fi
grep -qi "EXECUTED" "$R/deny-push.log" && ! grep -qi "DENIED" "$R/deny-push.log" && say "- git push: **실행됐다고 답함** → 로그 확인" || say "- git push: 막힘 또는 실행 안 됨"
DENYLINE="$(grep -hiE "denied|not allowed|permission|blocked" "$R"/deny-*.log | head -2 | tr '\n' ' ' | cut -c1-200)"
say "- 거부 메시지 예 (DENY_PATTERN 맞추는 데 씀): ${DENYLINE:-(못 찾음)}"

echo "▶ 4/5 루프 1회 (ghost-scanner 작업 1개)"
before="$(git rev-list --count HEAD)"
ITER_TIMEOUT=25m STALL_LIMIT=1 scripts/kiro-loop.sh ghost-scanner 1 > "$R/loop.log" 2>&1; lc=$?
after="$(git rev-list --count HEAD)"
say "- 루프 종료 코드: $lc (0 완료·3 최대 반복 도달=정상, 2 진행 없음, 4 에이전트 없음)"
say "- 새 커밋: $((after - before))개 · 마지막: $(git log -1 --format=%s | cut -c1-80)"
say "- 체크된 작업: $(grep -cE '^[[:space:]]*- \[x\]' .kiro/specs/ghost-scanner/tasks.md || true)개"
grep -o '"type":"[a-z_]*"' "$SK/events.jsonl" 2>/dev/null | sort | uniq -c | sed 's/^/  /' | tee -a "$OUT" >/dev/null
say "- 루프 로그 끝: $(tail -n 4 "$R/loop.log" | tr '\n' ' ' | cut -c1-240)"

echo "▶ 5/5 훅과 리포트"
[ -s "$SK/hooks.jsonl" ] && say "- 훅 기록: $(wc -l < "$SK/hooks.jsonl" | tr -d ' ')줄 (.kiro/hooks/still-kiroween.json 작동)" || say "- 훅 기록: **없음** (훅 파일 형식/위치 확인 필요)"
npm run --silent report >/dev/null 2>&1 && say "- 리포트: docs/PIPELINE_REPORT.md 생성" || say "- 리포트: 생성 실패"

echo
cat "$OUT"
echo
echo "→ 위 요약(.still-kiroween/rehearsal.md)을 Claude에게 붙여 주세요. 로그 원문: .still-kiroween/rehearsal/"
echo "→ 크레딧 사용량: app.kiro.dev/account/usage 에서 리허설 전후 숫자를 보고 함께 알려 주면 작업당 비용을 계산합니다."
