#!/usr/bin/env bash
# Still Kiroween quality gate: type check + unit/property tests + build
set -euo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
npm run verify
