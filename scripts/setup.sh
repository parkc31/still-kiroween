#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# G0 설치 한 번에: zip을 푼 폴더에서 `bash scripts/setup.sh`
# 하는 일: 도구 확인 → git 저장소 → npm ci → (선택) 브라우저 → 실행 권한 → 검증 → 에이전트 파일 한도 확인
#          → Kiro 설정(에이전트 기본 상속 끄기) → 첫 커밋 → 다음에 할 일 출력
# 몇 번을 다시 돌려도 안전하다 (이미 된 건 건너뛴다). 크레딧을 쓰지 않는다.
# 옵션: --no-browser (Playwright 브라우저 설치 생략)
# ─────────────────────────────────────────────────────────────────────────────
set -uo pipefail
cd "$(dirname "$0")/.."
ok()   { printf '  \033[32m✓\033[0m %s\n' "$1"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$1"; WARN=$((WARN+1)); }
bad()  { printf '  \033[31m✗\033[0m %s\n' "$1"; FAIL=$((FAIL+1)); }
WARN=0; FAIL=0; BROWSER=1
for a in "$@"; do [ "$a" = "--no-browser" ] && BROWSER=0; done

echo "▶ 1/8 도구 확인"
if command -v node >/dev/null; then
  NV="$(node -p 'process.versions.node.split(".")[0]')"
  [ "$NV" -ge 20 ] && ok "node $(node -v)" || bad "node 20 이상 필요 (지금 $(node -v)) → https://nodejs.org 또는 brew install node"
else bad "node 없음 → brew install node"; fi
command -v git >/dev/null && ok "git $(git --version | awk '{print $3}')" || bad "git 없음 → xcode-select --install"
command -v tmux >/dev/null && ok "tmux (병렬 실행 화면)" || warn "tmux 없음 → brew install tmux (없어도 백그라운드로 돈다)"
if command -v timeout >/dev/null || command -v gtimeout >/dev/null; then ok "timeout (작업당 시간 제한)"
else warn "timeout 없음 → brew install coreutils (없으면 작업이 멈춰도 끊지 못한다)"; fi
if command -v kiro-cli >/dev/null; then ok "kiro-cli $(kiro-cli --version 2>/dev/null | head -1)"
else warn "kiro-cli 없음 → curl -fsSL https://cli.kiro.dev/install | bash  그다음 kiro-cli login"; fi
[ "$FAIL" -gt 0 ] && { echo "필수 도구가 없어 멈춥니다."; exit 1; }

echo "▶ 2/8 git 저장소"
if git rev-parse --git-dir >/dev/null 2>&1; then ok "이미 git 저장소 ($(git branch --show-current))"
else git init -q -b main && ok "git init (main)"; fi
git config user.name >/dev/null || warn "git user.name 미설정 → git config --global user.name \"Chan Park\""
git config user.email >/dev/null || warn "git user.email 미설정 → GitHub noreply 주소 권장"

echo "▶ 3/8 의존성 (npm ci)"
if npm ci --no-audit --no-fund >/tmp/sk-npm.log 2>&1; then ok "npm ci"; else bad "npm ci 실패 → /tmp/sk-npm.log"; exit 1; fi

echo "▶ 4/8 e2e 브라우저"
if [ "$BROWSER" = "1" ]; then
  npx playwright install chromium >/tmp/sk-pw.log 2>&1 && ok "playwright chromium" || warn "브라우저 설치 실패 (e2e만 영향) → /tmp/sk-pw.log"
else warn "생략 (--no-browser). e2e 작업 전에 npx playwright install chromium"; fi

echo "▶ 5/8 실행 권한"
chmod +x scripts/*.sh .kiro/scripts/*.sh 2>/dev/null && ok "scripts/*.sh"

echo "▶ 6/8 검증 (npm run verify)"
if npm run verify >/tmp/sk-verify.log 2>&1; then ok "타입검사 + 테스트 + 빌드 + 확장 빌드"; else bad "verify 실패 → /tmp/sk-verify.log"; fi
node scripts/check-resources.mjs >/tmp/sk-res.log 2>&1 && ok "에이전트 resources 한도(32파일·10만 자) 안" || warn "에이전트 resources 한도 초과 → /tmp/sk-res.log"

echo "▶ 7/8 Kiro 설정"
if command -v kiro-cli >/dev/null; then
  # 커스텀 에이전트는 기본으로 steering·skills·AGENTS.md를 상속한다(문서). 우리 에이전트는 resources에 직접 적었으므로 끈다.
  if kiro-cli settings --workspace chat.disableInheritingDefaultResources true >/tmp/sk-kiro.log 2>&1; then ok "에이전트 기본 상속 끔 (이 워크스페이스만)"
  else warn "설정 명령 실패 — CLI 버전 확인 후 수동: kiro-cli settings --workspace chat.disableInheritingDefaultResources true"; fi
else warn "kiro-cli 설치 후 setup.sh를 한 번 더 돌리면 이 단계가 된다"; fi

echo "▶ 8/8 첫 커밋"
if git rev-parse HEAD >/dev/null 2>&1; then ok "커밋 있음 ($(git log --oneline | wc -l | tr -d ' ')개)"
else git add -A && git commit -q -m "chore: Still Kiroween 자율 실행 환경" && ok "첫 커밋"; fi
git check-ignore -q .kiro && bad ".kiro가 gitignore에 걸림 — 제출 실격 사유" || ok ".kiro 추적 중 (제출 조건)"

echo
echo "결과: 실패 $FAIL · 주의 $WARN"
cat <<'NEXT'
다음 할 일:
  1) GitHub에 공개 저장소 만들고 push            (docs/AUTONOMY.md 1-2)
  2) kiro-cli login  ← Kiro 계정과 같은 로그인 방식
  3) kiro-cli chat 안에서 /model → 보이는 모델 ID를 scripts/pipeline.conf(또는 pipeline.free.conf)에 반영
  4) bash scripts/rehearsal.sh --free   (크레딧 전 리허설, 결과 요약을 Claude에게 보여 주기)
NEXT
