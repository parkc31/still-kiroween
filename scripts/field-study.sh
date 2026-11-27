#!/usr/bin/env bash
# 본 조사 (G2, 판정 엔진 완성 후 사람이 실행): Kiro 에이전트가 만든 판정 엔진을 공개 저장소에 돌린다.
# 사용: scripts/field-study.sh docs/field-study/pilot-sample.txt   → docs/field-study/results.json, docs/field-study/RESULTS.md
# 크레딧을 쓰지 않는다 (AI 호출 없음). 네트워크: github.com clone 만.
set -uo pipefail
TO="$(command -v timeout || command -v gtimeout || true)"   # macOS: brew install coreutils → gtimeout
LIST="${1:?repo 목록 파일}"; ROOT="$(git rev-parse --show-toplevel)"; W="${TMPDIR:-/tmp}/sk-field"; OUT="$ROOT/docs/field-study/snapshots"
mkdir -p "$W" "$OUT"
[ -f "$ROOT/scripts/snapshot.mjs" ] || { echo "scripts/snapshot.mjs 없음 — ghost-scanner spec이 먼저 끝나야 한다"; exit 1; }
while IFS= read -r repo; do
  [ -z "$repo" ] && continue
  d="$W/$(echo "$repo" | tr / _)"
  # 스냅샷에는 파일 목록 + .kiro 내용 + git 날짜가 필요하다 → 전체 이력, 파일은 체크아웃
  [ -d "$d/.git" ] || ${TO:+$TO 180} git clone -q --filter=blob:none "https://github.com/$repo" "$d" 2>/dev/null || { echo "skip $repo"; continue; }
  node "$ROOT/scripts/snapshot.mjs" "$d" "$OUT/$(echo "$repo" | tr / _).json" "$repo" >/dev/null 2>&1 || echo "snapshot 실패 $repo"
done < "$LIST"
npx vite-node "$ROOT/scripts/field-study-summary.ts" "$OUT" "$ROOT/docs/field-study"
