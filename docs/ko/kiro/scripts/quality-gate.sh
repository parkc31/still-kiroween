#!/usr/bin/env bash
# Still Kiroween 품질 게이트: 타입 검사 + 단위/속성 테스트 + 빌드
set -euo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
npm run verify
