---
inclusion: always
name: tech
description: 기술 스택, 명령어, 의존성 고정, 테스트 규칙, Kiro 형식 변경 표(legacy 판정 근거).
---

# 기술 규칙

## 스택 (바꾸지 않는다)
- TypeScript (strict), 프레임워크 없음 (바닐라 DOM 렌더 함수)
- **확장 호스트**: VS Code Extension API (`engines.vscode` ^1.90, Kiro IDE = Code OSS 기반, Open VSX). `esbuild`로 `dist-ext/extension.js` 번들 (CommonJS, external: vscode)
- **패널/웹 데모**: Vite로 `dist/` 빌드. 같은 번들을 확장 웹뷰가 로드하고, GitHub Pages가 웹 데모로 배포
- **장면**: Canvas 2D. 엔진(배치·번짐·상태 기계)은 순수 함수, 그림은 skin 모듈(`Skin` 인터페이스는 contracts.ts). 화풍은 소프트 3D 클레이(design.md) — 이미지 파일 없이 코드로 그린다
- 런타임 의존성: `yaml`, `picomatch`. 이 둘 말고 추가하지 않는다.
- 개발 의존성: `vitest`, `fast-check`, `@playwright/test`, `typescript`, `vite`, `esbuild`, `@types/vscode`, `@vscode/vsce`
- 배포: 웹 데모 = GitHub Pages (`base: './'`), 확장 = `.vsix` (GitHub Release) + (Should) Open VSX

## 명령어
| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run typecheck` | 타입 검사 |
| `npm test` | 단위 + 속성 테스트 (vitest run) |
| `npm run verify` | typecheck + test + build. **모든 작업의 기본 완료 조건** |
| `npm run e2e` | Playwright (패널 웹 빌드 대상) |
| `npm run build:ext` | 확장 번들 (`dist-ext/extension.js`) |
| `npm run package` | `.vsix` 생성 (`vsce package`) |
| `npm run report` | 파이프라인 리포트 `docs/PIPELINE_REPORT.md` 생성 |
| `npm run snapshot -- <repo경로> <출력.json> <이름>` | 로컬 git 저장소 → 스냅샷 JSON |
| `npm run self-scan` | 이 저장소를 스냅샷해서 `src/samples/still-kiroween.json` 갱신 후 유령 요약 출력 |

## 의존성 규칙
- `npm install`, `package.json` 수정 금지 (권한으로도 막혀 있음). 필요하면 BLOCKED 절차(autonomy.md).
- 브라우저 표준 API와 위 의존성으로 해결한다.

## 코드 규칙
- 계약 타입은 `src/contracts.ts` 하나에만 있다. 고치지 않는다 (권한으로 막힘). 바꿔야 하면 `docs/contract-changes.md`에 제안을 쓰고 기존 계약으로 우회한다.
- `vscode` 모듈은 `src/extension/**`에서만 import 한다. 나머지는 vscode 없이 node에서 테스트 가능해야 한다.
- 스캐너와 장면 계산은 **순수 함수**: 입력이 같으면 출력이 같다. DOM, `Date.now()`, `Math.random()`을 쓰지 않는다 (장면 애니메이션 난수는 시드 고정 함수 사용).
- 파일 하나 400줄 넘기지 않는다. 함수 50줄 넘으면 나눈다.
- 경로는 항상 POSIX(`/`), 저장소 루트 기준 상대 경로, 앞의 `./` 제거.
- `console.log` 남기지 않는다 (스크립트 제외).

## 테스트 규칙
- 작업마다 테스트를 같이 쓴다. 테스트 파일은 `tests/<영역>/*.test.ts`.
- property-based test(fast-check)는 spec에 적힌 속성만 쓴다. 실행 횟수 기본값(100) 유지.
- 픽셀 렌더링은 순수 함수로 RGBA 버퍼를 만든 뒤 버퍼를 검사한다 (canvas 없이 node에서 테스트).
- 테스트가 실패하면 테스트를 지우거나 약하게 만들지 않는다. 코드를 고친다.

## Kiro 형식 변경 (legacy-hook · legacy-agent 판정 근거, 2026-11-27 공식 문서 확인)
- 출처: https://kiro.dev/docs/ide/whats-new-v1/hooks/ , https://kiro.dev/docs/custom-agents/configuration-reference/ , https://kiro.dev/docs/cli/v3/hooks-migration/
- Kiro IDE 1.0: 예전 `.kiro.hook`은 Agent Hooks 패널에서 업그레이드 배지로 마이그레이션한다. `userTriggered`만 legacy 라벨로 계속 실행 가능.
- 새 형식: `.kiro/hooks/*.json`, `{ "version": "v1", "hooks": [{ name, trigger, matcher?, action: { type: "command"|"agent", command|prompt } }] }`. IDE와 CLI가 같은 파일을 읽는다.
- 트리거 이름 대응 (퇴마 diff에 그대로 쓴다):
| 예전 `when.type` | v1 `trigger` |
|---|---|
| agentSpawn | SessionStart |
| agentStop | Stop |
| promptSubmit | UserPromptSubmit |
| preToolUse | PreToolUse |
| postToolUse | PostToolUse |
| fileCreated | PostFileCreate |
| fileEdited | PostFileSave |
| fileDeleted | PostFileDelete |
| preTaskExecution | PreTaskExec |
| postTaskExecution | PostTaskExec |
| userTriggered | (없음 — manual steering 파일로 대체. 판정 제외) |
- 예전 `when.patterns`(glob 배열) → v1 `matcher`(정규식) 변환은 퇴마 diff에서 `note`로 "check the regex"를 붙인다. `then.type`: `askAgent` → `agent`(prompt), `runCommand` → `command`.
- 에이전트: "CLI V3 and IDE 1.0 don't read `toolsSettings`." `allowedTools`는 CLI 2.x 필드.
- **실측 (2026-11-28, Kiro CLI 3.6.2)**: `permissions`가 없는 예전 JSON 프로필은 건너뛰지 않고 **첫 로드 때 자동으로 V3로 변환**된다. 로그: `[agent] Upgraded …/tester.json to the V3 format; the original is saved as …/tester.json.bak`. 변환 결과:
  - `toolsSettings.shell.deniedCommands: ["git push.*"]` → `permissions.rules`에 `{ "capability": "shell", "match": ["git push*"], "effect": "deny" }` (끝의 `.*` → `*`)
  - `allowedTools: ["read","shell"]` → `fs_read` allow, `shell` allow(전체)
  - 예전 `allowedTools`·`toolsSettings` 블록은 **그대로 남고**, `"kiroUpgrade": { "revision", "fingerprint", "source" }`가 추가된다. 원본은 `.json.bak`.
  - 그래서 변환 뒤 `toolsSettings`에 추가한 금지 명령은 아무 효과가 없다 → legacy-agent (a) 판정.
- 워크스페이스 설정은 `.kiro/settings/cli.json`에 저장된다. 예: `{ "chat.disableInheritingDefaultResources": true }`. 같은 폴더의 `cli.json.lock`은 커밋하지 않는다(.gitignore).
