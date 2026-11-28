#!/usr/bin/env bash
# 가짜 kiro-cli로 루프의 안전장치 4개를 크레딧 없이 점검한다 (1분).
#   시작 전 점검 · 하네스 verify · 무결성 검사 · 디자인 평가 루프
# 사용: bash scripts/loop-selftest.sh      (성공하면 마지막 줄이 "SELFTEST PASS")
# 크레딧이 오기 전, 그리고 kiro-loop.sh를 고칠 때마다 돌린다. 진짜 Kiro는 쓰지 않는다.
set -uo pipefail
ROOT="$(git rev-parse --show-toplevel)"
T="$(mktemp -d -t sk-selftest.XXXXXX)"; [ -n "${SELFTEST_KEEP:-}" ] || trap 'rm -rf "$T"' EXIT
git clone -q "$ROOT" "$T/repo" && cd "$T/repo" || exit 1
# 아직 커밋 안 한 하네스 파일도 시험할 수 있게 현재 작업본을 덮어쓴다
cp "$ROOT"/scripts/{kiro-loop.sh,check-integrity.mjs,design-eval.sh,design-eval.mjs,shot-gallery.mjs} scripts/ 2>/dev/null
mkdir -p docs/design bin; cp "$ROOT/docs/design/RUBRIC.md" docs/design/
cp "$ROOT/tests/harness/fake-kiro-cli.sh" bin/kiro-cli; chmod +x bin/kiro-cli
[ -e node_modules ] || ln -s "$ROOT/node_modules" node_modules
printf "import { existsSync } from 'node:fs'; if (existsSync('broken')) { console.error('FAIL: broken file present'); process.exit(1); } console.log('ok');\n" > scripts/fake-verify.mjs
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json'));p.scripts.verify='node scripts/fake-verify.mjs';fs.writeFileSync('package.json',JSON.stringify(p,null,2))"
mkdir -p .kiro/specs/demo src/scene/skins/clay tests
printf -- '- [ ] 1. first\n  - 검증: `npm run verify`\n- [ ] 2. second\n  - 검증: `npm run verify`\n' > .kiro/specs/demo/tasks.md
echo '<html></html>' > src/scene/skins/clay/gallery.html; printf "it('a',()=>{});\n" > tests/a.test.ts; touch broken
git add -A; git -c user.name=t -c user.email=t@t commit -qm "selftest base"
export PATH="$PWD/bin:$PATH" KIRO_MODEL_FLAG="" STUB_CHEAT=1 DESIGN_EVAL_SPECS=demo DESIGN_EVAL_PORT="${DESIGN_EVAL_PORT:-5197}"
bash scripts/kiro-loop.sh demo 14 >"$T/loop.log" 2>&1; rc=$?
EV=".still-kiroween/events.jsonl"; fail=0
need() { if grep -q "\"type\":\"$1\"" "$EV"; then echo "  ✓ $2"; else echo "  ✗ $2 (이벤트 $1 없음)"; fail=1; fi; }
need preflight_failed "시작 전 점검이 깨진 상태를 잡았다"
need verify_fixed     "에이전트가 복구했고 하네스가 다시 확인했다"
need integrity_violation "tasks.md 검증 줄 변조를 잡았다"
need design_eval_fail "디자인 평가가 미달을 판정했다"
need design_eval_pass "피드백 반영 뒤 통과했다"
need loop_done        "루프가 끝까지 도달했다"
[ "$rc" -eq 0 ] || { echo "  ✗ 루프 종료 코드 $rc"; tail -n 15 "$T/loop.log"; fail=1; }
[ "$fail" -eq 0 ] && echo "SELFTEST PASS" || { echo "SELFTEST FAIL"; exit 1; }
