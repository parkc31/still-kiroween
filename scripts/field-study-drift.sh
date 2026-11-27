#!/usr/bin/env bash
# 예비 조사(사람+Claude가 작성, 제품 코드 아님): 공개 저장소에서 ".kiro는 멈췄는데 코드는 계속 바뀌는가"를 git 날짜만으로 잰다.
# 사용: scripts/field-study-drift.sh docs/field-study/pilot-sample.txt > docs/field-study/pilot-drift.tsv
set -uo pipefail
TO="$(command -v timeout || command -v gtimeout || true)"   # macOS: brew install coreutils → gtimeout
LIST="${1:?repo 목록 파일}"; W="${TMPDIR:-/tmp}/sk-field"; mkdir -p "$W"
printf "repo\tlast_commit\tfirst_commit\tlast_kiro_commit\n"
xargs -P 8 -I{} sh -c 'd="'"$W"'/$(echo {} | tr / _)"; [ -d "$d" ] || '"${TO:+$TO 90}"' git clone -q --filter=blob:none --no-checkout "https://github.com/{}" "$d" 2>/dev/null || exit 0
printf "%s\t%s\t%s\t%s\n" {} "$(git -C "$d" log -1 --format=%cI)" "$(git -C "$d" log --reverse --format=%cI | head -1)" "$(git -C "$d" log -1 --format=%cI -- .kiro)"' < "$LIST"
