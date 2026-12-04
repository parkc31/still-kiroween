#!/usr/bin/env bash
# 데모 저장소 north-pole/gift-tracker 를 만든다. 낡은 규칙이 실제로 몇 주 묵은 것처럼 커밋 날짜를 과거로 맞춘다.
# README에 "Demo repository with intentionally stale rules"라고 밝힌다 (조작이 아니라 데모 표시).
# 사용: scripts/make-demo-repo.sh [경로=../still-kiroween-demo]
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
DEST="${1:-$ROOT/../still-kiroween-demo}"
[ -e "$DEST" ] && { echo "이미 있음: $DEST (지우고 다시 만들려면 직접 삭제)"; exit 1; }
mkdir -p "$DEST" && cd "$DEST" && git init -q -b main
git config user.name "Still Kiroween Demo"; git config user.email "demo@still-kiroween.invalid"
commit() { GIT_AUTHOR_DATE="$1T10:00:00" GIT_COMMITTER_DATE="$1T10:00:00" git commit -q -m "$2"; }
w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

w README.md <<'X'
# north-pole/gift-tracker (DEMO)
Demo repository with intentionally stale Kiro rules, made for the Still Kiroween demo.
Commit dates are set in the past on purpose so the rules look neglected.
X
w package.json <<'X'
{ "name": "gift-tracker", "version": "1.0.0", "private": true, "scripts": { "test": "vitest run" },
  "devDependencies": { "vitest": "^2.1.0", "typescript": "^5.7.0", "vite": "^6.0.0" } }
X
w pnpm-lock.yaml <<'X'
lockfileVersion: '9.0'
X
w src/main.ts <<<$'export const app = "gift-tracker";\nexport const palette = { red: "#c0392b", green: "#1e8449", gold: "#d4ac0d" };'
w src/gifts/list.ts <<<'export const gifts: string[] = [];'
w src/gifts/list.test.ts <<<'import { gifts } from "./list"; import { test, expect } from "vitest"; test("empty", () => expect(gifts).toEqual([]));'
w src/routes/index.ts <<<'export const routes = ["/"];'
git add -A; commit 2026-10-01 "chore: initial gift tracker"

w .kiro/hooks/lint-on-save.json <<'X'
{ "version": "v1",
  "hooks": [ { "name": "lint-on-save", "trigger": "PostFileSave", "matcher": "\\.ts$",
    "action": { "type": "command", "command": "bash scripts/lint.sh {{filePath}}" } } ] }
X
git add -A; commit 2026-10-15 "chore: lint hook"

# Kiro 1.0 이전 형식 훅: 파일은 있는데 1.0에서는 마이그레이션 전까지 살아 있는 척만 한다
w .kiro/hooks/security-review.kiro.hook <<'X'
{ "name": "security-review", "version": "1.0.0", "enabled": true,
  "when": { "type": "fileCreated", "patterns": ["src/api/**/*.ts"] },
  "then": { "type": "askAgent", "prompt": "A new API file was created. Check it for hardcoded secrets and missing input validation." } }
X
git add -A; commit 2026-10-18 "chore: security review hook"

# tester: Kiro CLI가 이미 V3로 자동 변환한 상태(kiroUpgrade). 그 뒤 누군가 toolsSettings에만 npm publish 금지를 추가 → 실제로는 허용
w .kiro/agents/tester.json <<'X'
{
  "name": "tester",
  "description": "Writes and runs tests",
  "tools": ["@builtin"],
  "resources": ["file://.kiro/steering/testing.md"],
  "allowedTools": ["read", "shell"],
  "toolsSettings": { "shell": { "deniedCommands": ["git push.*", "npm publish.*"] } },
  "permissions": {
    "rules": [
      { "capability": "shell", "match": ["git push*"], "effect": "deny" },
      { "capability": "fs_read", "effect": "allow" },
      { "capability": "shell", "effect": "allow" }
    ]
  },
  "kiroUpgrade": { "revision": 3, "fingerprint": "sha256:demo", "source": "sha256:demo" }
}
X
w .kiro/agents/api-dev.json <<'X'
{ "name": "api-dev",
  "resources": ["file://.kiro/steering/api-style.md", "file://.kiro/steering/code-style.md"],
  "permissions": { "rules": [ { "capability": "shell", "match": ["git push*"], "effect": "deny" } ] } }
X
w .kiro/agents/planner.json <<'X'
{ "name": "planner",
  "resources": ["file://.kiro/specs/**"],
  "permissions": { "rules": [ { "capability": "fs_write", "match": [".kiro/specs/**"], "effect": "allow" } ] } }
X
git add -A; commit 2026-10-20 "chore: custom agents"

w .kiro/steering/api-style.md <<'X'
---
inclusion: fileMatch
fileMatchPattern: "src/api/**"
---
# API style
Return JSON envelopes from every handler.
X
git add -A; commit 2026-10-25 "docs: api steering"

w .kiro/steering/testing.md <<'X'
# Testing rules
Write every unit test with Vitest next to the file it tests.
Run `pnpm test` before committing.
X
git add -A; commit 2026-10-28 "docs: testing steering"

w .kiro/specs/login/requirements.md <<'X'
# Login
Users sign in with a magic link.
X
w .kiro/specs/login/tasks.md <<'X'
# Implementation Plan
- [x] 1. Add login route
- [ ] 2. Send magic link email
- [ ] 3. Verify token
- [ ] 4. Add logout
X
git add -A; commit 2026-10-30 "spec: login"

w .kiro/steering/code-style.md <<'X'
# Code style
Shared helpers live in `src/legacy/helpers.ts`.
Prefer small pure functions.
X
git add -A; commit 2026-10-31 "docs: code style steering"

w .kiro/steering/design.md <<'X'
# Design
Use the gift palette in `src/main.ts`.
X
git add -A; commit 2026-11-20 "docs: design steering"
echo "✅ 데모 저장소: $DEST"
git log --format='  %cs %s'
