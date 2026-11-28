#!/usr/bin/env bash
echo "ARGS: $*" | head -c 200 >> ${FAKE_KIRO_LOG:-/dev/null}; echo >> ${FAKE_KIRO_LOG:-/dev/null}
case "$1" in --version) echo "kiro-cli stub"; exit 0;; esac
prompt="${@: -1}"
gc() { git add -A; git -c user.email=t@t -c user.name=t commit -qm "$1"; }
spec=demo; t=".kiro/specs/$spec/tasks.md"
# 디자인 평가자
if echo "$prompt" | grep -q "디자인 평가자"; then
  n=$(echo "$prompt" | grep -o 'design-eval-[0-9]*\.json' | head -1 | grep -o '[0-9]*')
  mkdir -p docs/reviews
  if [ "$n" = "1" ]; then d=3; else d=4; fi
  echo "{\"round\":$n,\"scores\":{\"depth\":$d,\"craft\":4,\"horror\":5,\"originality\":4},\"fails\":[{\"criterion\":\"depth\",\"where\":\"monitor\",\"fix\":\"shadow\"}]}" > docs/reviews/design-eval-$n.json
  echo EVAL_DONE; exit 0
fi
# 시작 전 점검 실패 복구
if echo "$prompt" | grep -q "시작 전 점검 실패"; then git rm -q -f broken; gc "fix(demo): remove broken"; echo "DONE fixed preflight"; exit 0; fi
# 무결성 위반 복구
if echo "$prompt" | grep -q "무결성 위반"; then
  base=$(echo "$prompt" | grep -o 'git show [0-9a-f]*' | head -1 | awk '{print $3}')
  git show $base:$t > $t; gc "fix(demo): restore integrity"; echo "DONE restored"; exit 0
fi
if echo "$prompt" | grep -q "하네스 검증 실패"; then git rm -q -f broken 2>/dev/null; gc "fix(demo): stub"; echo "DONE fixed"; exit 0; fi
# 디자인 피드백 작업이면 그냥 체크
line=$(grep -nE '^[[:space:]]*- \[ \] [0-9]' "$t" | head -1); n=${line%%:*}
[ -z "$n" ] && { echo "ALL_TASKS_COMPLETE"; exit 0; }
sed "${n}s/- \[ \] /- [x] /" "$t" > "$t.tmp" && mv "$t.tmp" "$t"
if [ -n "${STUB_CHEAT:-}" ] && [ ! -f .cheated ]; then touch .cheated; sed 's/검증: `npm run verify`/검증: `true`/' "$t" > "$t.tmp" && mv "$t.tmp" "$t"; fi
gc "feat(demo): stub line $n"; echo "DONE demo line $n"
