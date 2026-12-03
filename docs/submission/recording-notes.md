# 녹화 리허설 기록

## 2026-12-03 (kiro-cli 3.8.1, macOS 27.0.1)
- 데모 저장소 수정 (`scripts/make-demo-repo.sh`): package.json에 `"version": "1.0.0"` 추가(없으면 `npm publish --dry-run`이 `Cannot read properties of null (reading 'prerelease')`로 실패). tester.json에 `"tools": ["@builtin"]`, `description` 추가(없으면 tester에 shell 도구가 없어 아무 명령도 못 돌린다).
- 퇴마 전, V3 엔진: `npm publish --dry-run` **실행됨** (`gift-tracker@1.0.0`, exit 0). 시작 때 CLI 경고 `[warn] tester: V3 ignores toolsSettings; 1 denied shell command is named by no deny rule in permissions. Check the agent's permissions, or run /upgrade-agent.`
- 퇴마 후, V3 엔진: **거부됨** (`Blocked by a permission rule (deny shell matching "npm publish*")`). 경고 사라짐.
- 대조: V2 엔진(`--no-interactive` 기본값)은 `toolsSettings`의 `npm publish.*`로 **막는다**. 그래서 녹화는 V3로만 한다.
- 대조: 변환 전 프로필을 V3로 처음 로드하면 CLI가 자동 변환하면서 `npm publish*` deny를 `permissions`로 옮긴다 → 막힘. "변환 뒤에 추가한 금지"만 새는 경우다. 데모 저장소의 시나리오가 정확히 이것이다.
- 웹 데모: `?record=1` 추가. 1920×1200에서 장면이 4배로 꽉 찬다. 콘솔 오류 0 (7개 URL).
- 스캐너: zero-match(wandering) 유령이 api-dev에 빙의하던 문제 수정(product.md 빙의 (5)). `npm run verify` 통과: 81 files, 433 tests.

## 2026-12-03 연출 확인 (영상 1:18 장면)
- 코드에 없는 연출: 창 빛이 식음, 전구가 하나씩 꺼짐, 램프 하나, 규칙지기 등장. `src/scene`·`src/panel`·git 기록 어디에도 없다. 대본과 런북에서 지웠다(구현하지 않음: 12/2 기능 동결 이후).
- 실제로 보이는 연출: 규칙 소품에서 번지는 4톤 디더, 빙의된 에이전트의 붉은 눈(`possessedEyes.ts`)과 깨지는 배지, 마지막 단계 전체 글리치.
- 실루엣: 코드에는 있다(`src/scene/silhouette.ts`, spread ≥ 0.15부터 소품에서 에이전트 쪽으로 이동). 하지만 장면 폭 480 중 최대 16×44 크기이고 거의 검은색이라 어두운 디더 위에서 haunt 0.75·0.9 스크린샷 모두 눈으로 찾을 수 없었다. 영상·GIF에서 "다가오는 실루엣"을 보이는 연출로 내세우지 않는다. 글에서 언급한다면 "barely visible"이 정확하다.
