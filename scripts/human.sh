#!/usr/bin/env bash
# 사람이 개입할 때마다 한 줄 기록 → 리포트의 "Human interventions" 숫자가 된다.
# 사용: scripts/human.sh "G1 리뷰 보고서 읽고 판정 규칙 하나 수정"
set -euo pipefail
NOTE="${1:?무엇을 했는지 한 줄로 적어주세요}"
HOME_DIR="$(cd "$(git rev-parse --git-common-dir)/.." && pwd)"; mkdir -p "$HOME_DIR/.still-kiroween"
N="$(printf '%s' "$NOTE" | sed 's/\\/\\\\/g; s/"/\\"/g')"
printf '{"ts":"%s","spec":"-","agent":"human","model":"-","type":"human","note":"%s"}\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$N" >> "$HOME_DIR/.still-kiroween/events.jsonl"
echo "기록됨: $NOTE"
