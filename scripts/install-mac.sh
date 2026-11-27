#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Still Kiroween 설치 (macOS)
# 사용:  bash ~/Downloads/install-kiroween.sh            → ~/Projects/still-kiroween
#        bash ~/Downloads/install-kiroween.sh ~/원하는/폴더
# 하는 일:
#   1) Homebrew 확인  2) node·tmux·coreutils  3) Kiro CLI 설치
#   4) GitHub(parkc31/still-kiroween)에서 clone (실패하면 ~/Downloads의 zip)
#   5) kiro-cli login  6) scripts/setup.sh (npm 설치·검증·첫 커밋)
# 이미 된 단계는 건너뛴다. 몇 번을 다시 돌려도 안전하다. 기존 프로젝트 폴더는 덮어쓰지 않는다.
# ─────────────────────────────────────────────────────────────────────────────
set -uo pipefail

DEST="${1:-$HOME/Projects/still-kiroween}"
ok()   { printf '  \033[32m✓\033[0m %s\n' "$1"; }
info() { printf '  \033[36m·\033[0m %s\n' "$1"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$1"; }
die()  { printf '  \033[31m✗\033[0m %s\n' "$1"; exit 1; }
ask()  { printf '  \033[35m?\033[0m %s [y/N] ' "$1"; read -r a; [ "$a" = "y" ] || [ "$a" = "Y" ]; }

echo "🎃 Still Kiroween 설치 → $DEST"
[ "$(uname)" = "Darwin" ] || warn "macOS가 아닙니다. 그래도 진행합니다 (brew 단계는 건너뜀)."

# ── 1) Homebrew ──────────────────────────────────────────────────────────────
echo "▶ 1/6 Homebrew"
if [ "$(uname)" = "Darwin" ]; then
  [ -x /opt/homebrew/bin/brew ] && eval "$(/opt/homebrew/bin/brew shellenv)"
  [ -x /usr/local/bin/brew ] && eval "$(/usr/local/bin/brew shellenv)"
  if command -v brew >/dev/null; then ok "brew $(brew --version | head -1 | awk '{print $2}')"
  else
    warn "Homebrew가 없습니다 (node·tmux 설치에 필요)."
    if ask "공식 설치 스크립트로 Homebrew를 설치할까요? (Mac 비밀번호를 물어봅니다)"; then
      /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" || die "Homebrew 설치 실패"
      [ -x /opt/homebrew/bin/brew ] && eval "$(/opt/homebrew/bin/brew shellenv)"
      [ -x /usr/local/bin/brew ] && eval "$(/usr/local/bin/brew shellenv)"
      command -v brew >/dev/null && ok "brew 설치됨" || die "새 터미널을 열고 이 스크립트를 다시 실행하세요"
    else die "https://brew.sh 에서 설치한 뒤 다시 실행하세요"; fi
  fi
fi

# ── 2) node · tmux · coreutils ───────────────────────────────────────────────
echo "▶ 2/6 node · tmux · coreutils"
need=""
if command -v node >/dev/null; then
  NV="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$NV" -ge 20 ]; then ok "node $(node -v)"; else warn "node $(node -v) → 20 이상 필요"; need="$need node"; fi
else need="$need node"; fi
command -v tmux >/dev/null && ok "tmux" || need="$need tmux"
{ command -v timeout >/dev/null || command -v gtimeout >/dev/null; } && ok "timeout" || need="$need coreutils"
if [ -n "$need" ]; then
  if command -v brew >/dev/null; then
    info "brew install$need"
    # shellcheck disable=SC2086
    brew install $need >/tmp/sk-brew.log 2>&1 || brew upgrade $need >>/tmp/sk-brew.log 2>&1 || die "brew 설치 실패 → /tmp/sk-brew.log"
    ok "설치:$need"
  else die "다음을 설치하세요:$need"; fi
fi
command -v git >/dev/null && ok "git" || die "git 없음 → xcode-select --install 실행 후 다시"

# ── 3) Kiro CLI ──────────────────────────────────────────────────────────────
echo "▶ 3/6 Kiro CLI"
export PATH="$HOME/.local/bin:$HOME/.kiro/bin:$PATH"
if command -v kiro-cli >/dev/null; then ok "kiro-cli $(kiro-cli --version 2>/dev/null | head -1)"
else
  info "공식 설치: curl -fsSL https://cli.kiro.dev/install | bash"
  curl -fsSL https://cli.kiro.dev/install | bash || die "Kiro CLI 설치 실패"
  hash -r
  if command -v kiro-cli >/dev/null; then ok "kiro-cli 설치됨 ($(command -v kiro-cli))"
  else die "설치는 됐지만 PATH에 없습니다. 터미널을 새로 열고 이 스크립트를 다시 실행하세요."; fi
fi

# ── 4) 프로젝트 폴더 (GitHub에서 clone, 실패하면 zip) ───────────────────────
echo "▶ 4/6 프로젝트 폴더"
REPO_URL="${SK_REPO:-https://github.com/parkc31/still-kiroween.git}"
if [ -f "$DEST/package.json" ] && [ -d "$DEST/.kiro" ]; then
  ok "이미 있음 — 덮어쓰지 않음 ($DEST)"
elif [ -e "$DEST" ] && [ -n "$(ls -A "$DEST" 2>/dev/null)" ]; then
  die "$DEST 가 비어 있지 않습니다. 다른 폴더를 인자로 주세요."
else
  mkdir -p "$(dirname "$DEST")" || die "폴더를 만들 수 없음: $(dirname "$DEST")"
  info "git clone $REPO_URL"
  if git clone -q "$REPO_URL" "$DEST" 2>/tmp/sk-clone.log; then ok "clone 완료 → $DEST (origin 연결됨)"
  else
    warn "clone 실패 (/tmp/sk-clone.log) → ~/Downloads의 zip으로 대신"
    ZIP="$(ls -t "$HOME"/Downloads/kiroween-starter*.zip 2>/dev/null | head -1)"
    [ -n "$ZIP" ] || die "zip도 없습니다. 네트워크를 확인하고 다시 실행하세요."
    mkdir -p "$DEST" && unzip -q "$ZIP" -d "$DEST" || die "압축 풀기 실패"
    [ -f "$DEST/package.json" ] && [ -d "$DEST/.kiro" ] && ok "zip 풀기 완료 → $DEST (나중에 git remote add origin $REPO_URL)" || die "zip 내용이 예상과 다릅니다"
  fi
fi
cd "$DEST" || die "폴더로 이동 실패"

# ── 5) 로그인 ────────────────────────────────────────────────────────────────
echo "▶ 5/6 Kiro 로그인"
warn "Kiro 웹(app.kiro.dev)에서 쓰는 것과 '같은 로그인 방식'을 고르세요 (Google이면 Google). 크레딧이 그 계정에 들어옵니다."
if ask "지금 kiro-cli login 을 실행할까요? (이미 로그인했으면 n)"; then
  kiro-cli login || warn "로그인이 끝나지 않았습니다. 나중에: kiro-cli login"
else info "건너뜀"; fi

# ── 6) 프로젝트 설치 ─────────────────────────────────────────────────────────
echo "▶ 6/6 프로젝트 설치 (scripts/setup.sh)"
if [ -z "$(git config --global user.name 2>/dev/null)" ]; then
  git config --global user.name "Chan Park"; info "git user.name = Chan Park"
fi
if [ -z "$(git config --global user.email 2>/dev/null)" ]; then
  warn "git user.email이 없습니다. GitHub noreply 주소 권장 (GitHub → Settings → Emails)."
  printf '  이메일 입력 (엔터 = 나중에): '; read -r em
  [ -n "$em" ] && git config --global user.email "$em" && ok "git user.email = $em"
fi
bash scripts/setup.sh

echo
echo "🎃 설치 끝. 프로젝트 폴더: $DEST"
echo "   다음은 README-설치.md 의 A-3(/model) → A-4(리허설). GitHub는 이미 연결돼 있습니다."
echo "   이 폴더로 이동:  cd \"$DEST\""
