# Requirements — ghost-scanner (spec A)

## 소개
`.kiro` 폴더를 읽어 증거가 있는 낡은 규칙(유령)을 찾고, 어느 에이전트에 빙의하는지, 오늘 기준 얼마나 번졌는지, 어떻게 퇴마하는지 계산하는 순수 TypeScript 엔진.
판정 기준의 원본은 `.kiro/steering/product.md`와 `tech.md`다. 이 문서와 충돌하면 steering이 이긴다.
공개 API는 `src/scanner/index.ts`의 `scan`, `hauntingAt`, `exorcise`이며 시그니처는 `src/contracts.ts`의 `ScanFn`, `HauntingAtFn`, `ExorciseFn`이다.

## Requirement 1 — 스냅샷 정규화
**User Story:** 개발자로서, 어디서 온 스냅샷이든 같은 방식으로 스캔되길 원한다. 그래야 결과가 소스에 따라 달라지지 않는다.

#### Acceptance Criteria
1. WHEN 스냅샷의 경로에 `./`, `\`, 중복 슬래시가 있으면 THEN 시스템은 POSIX 상대 경로로 정규화해야 한다 (SHALL).
2. WHEN `contents`에는 있는데 `files`에 없는 경로가 있으면 THEN 시스템은 그 경로를 `files`에 포함된 것으로 취급해야 한다.
3. WHEN `lastModified`에 없는 `.kiro` 파일이 있으면 THEN 시스템은 그 파일의 날짜를 `scannedAt`으로 취급해야 한다.
4. 시스템은 입력 스냅샷 객체를 변경하지 않아야 한다 (SHALL NOT mutate).
5. 시스템은 스냅샷을 파일 시스템 없이 만들 수 있는 `buildSnapshot({ name, source, isDemo, scannedAt, files, readFile, lastModified })` 도우미를 제공해야 한다 (확장 D와 스크립트가 같이 씀). `readFile`은 `.kiro/**`와 `package.json`에만 호출된다.

## Requirement 2 — 규칙 파일 파싱
**User Story:** 개발자로서, steering·spec·hook·agent 파일이 Kiro가 실제로 쓰는 형식대로 해석되길 원한다.

#### Acceptance Criteria
1. WHEN steering 파일에 YAML front matter가 있으면 THEN 시스템은 `inclusion`(always | fileMatch | manual | auto, 없으면 always)과 `fileMatchPattern`(문자열, 쉼표 구분 문자열, 또는 배열)을 읽어야 한다.
2. WHEN front matter가 깨졌으면 THEN 시스템은 예외를 던지지 않고 그 파일을 inclusion always, 패턴 없음으로 취급해야 한다.
3. WHEN `.kiro/agents/*.json`을 읽으면 THEN 시스템은 `name`(없으면 파일 이름)과 `resources` 중 `file://`로 시작하는 항목을 접두사를 뗀 glob으로 읽어야 한다. 깨진 JSON은 건너뛴다.
4. WHEN `.kiro/agents/*.md`에 front matter가 있으면 THEN 시스템은 같은 방식으로 `name`과 `resources`를 읽어야 한다.
5. WHEN `.kiro/hooks/*.kiro.hook`(예전 형식: `enabled`, `when.type`, `when.patterns`, `then.type`, `then.command|prompt`) 또는 `.kiro/hooks/*.json`(v1: `version`, `hooks[].name|trigger|matcher|action`)을 읽으면 THEN 시스템은 형식(legacy | v1), 켜짐 여부, 트리거, 그리고 command 안의 상대 스크립트 경로(`.sh`, `.mjs`, `.js`, `.ts`, `.py`로 끝나는 토큰)를 뽑아야 한다.
6. WHEN `.kiro/agents/*.json`을 읽으면 THEN 시스템은 `toolsSettings`·`allowedTools`·`permissions`·`kiroUpgrade` 최상위 키가 있는지, 그 줄 번호, `toolsSettings.shell.deniedCommands` 목록, `permissions.rules`의 shell deny `match` 목록을 함께 기록해야 한다. 또한 `.kiro/settings/cli.json`의 `chat.disableInheritingDefaultResources` 값을 읽어 빙의 계산에 넘긴다.

## Requirement 3 — 유령 판정 5종
**User Story:** 사용자로서, 증거가 확실한 규칙만 유령으로 보이길 원한다. 그래야 화면을 믿을 수 있다.

#### Acceptance Criteria
1. `dead-path`: WHEN steering 본문의 백틱 경로, 상대 마크다운 링크, `#[[file:경로]]`가 가리키는 경로가 `files`에도 없고 그 경로로 시작하는 파일도 없으면 THEN 증거를 만들어야 한다. URL, glob(`*`), 절대 경로, 확장자도 슬래시도 없는 토큰, 코드 블록 안 명령어는 경로로 보지 않는다.
2. `legacy-hook`: WHEN `.kiro/hooks/` 안 파일 이름이 `.kiro.hook`으로 끝나고, JSON의 `enabled`가 false가 아니며, `when.type`이 `userTriggered`가 아니면 THEN 증거를 만들어야 한다 (excerpt: `when.type` 줄). JSON이 깨졌으면 증거 대신 건너뛴다.
3. `legacy-agent`: WHEN `.kiro/agents/*.json`에 최상위 `toolsSettings` 또는 `allowedTools`가 있으면 THEN 증거를 만들어야 한다. 세 경우로 나눈다 (2026-11-28 Kiro CLI 3.6.2 실측: 예전 프로필은 첫 로드 때 V3로 자동 변환되고, `deniedCommands`는 `permissions` deny로 옮겨지며, 예전 블록과 `kiroUpgrade` 메타데이터가 파일에 남는다):
   - (a) **불일치** — `toolsSettings.shell.deniedCommands`의 항목 중, 정규식→glob 변환(끝의 `.*`→`*`) 후 `permissions.rules`의 `capability: "shell", effect: "deny"` `match`에 없는 것이 있으면: message "toolsSettings denies `<cmd>`, but Kiro only reads permissions — this command is allowed.", maxStage scary.
   - (b) **일치** — `permissions`가 있고 불일치가 없으면: message "toolsSettings/allowedTools are no longer read; edit permissions instead.", maxStage suspicious.
   - (c) **미변환** — `permissions`가 없으면: message "Kiro will rewrite this profile on its next load; review the generated permissions.", maxStage suspicious.
4. `zero-match`: WHEN steering이 `inclusion: fileMatch`이고 모든 패턴이 `files`의 어떤 파일과도 맞지 않으면 THEN 증거를 만들어야 한다.
5. `broken-hook`: WHEN v1 hook 파일(`.kiro/hooks/*.json`, `version: "v1"`)의 `command` 액션이 가리키는 스크립트 경로가 `files`에 없으면 THEN 증거를 만들어야 한다 (`{{filePath}}` 같은 템플릿 토큰은 경로로 보지 않는다).
6. 각 증거는 영어 `message` 한 문장, 원문 `excerpt`(최대 160자), 알 수 있으면 `line`을 가져야 한다.
7. 시스템은 이 5종 말고 다른 판정을 하지 않아야 한다 (SHALL NOT). 오래됐다는 이유만으로 유령을 만들지 않는다.

## Requirement 4 — 유령 조립과 빙의
**User Story:** 사용자로서, 유령이 어느 에이전트를 조종하는지 알고 싶다.

#### Acceptance Criteria
1. 시스템은 증거가 있는 규칙 파일마다 유령을 하나 만들고, 증거가 없는 규칙 파일은 `healthyRules`에 넣어야 한다.
2. 유령의 `kind`와 `maxStage`는 가장 심한 증거를 따른다: possessing(scary) > zombie(scary) > wandering(suspicious).
3. 빙의는 product.md "빙의 계산" 규칙 1~4를 정확히 따라야 한다.
4. 에이전트 파일이 없으면 시스템은 `{ id: 'kiro', displayName: 'Kiro', resources: [], isDefault: true }` 하나를 만들어야 한다.
5. 유령 `id`와 결과 배열 순서는 결정적이어야 한다 (ruleFile 사전순).

## Requirement 5 — 번짐 (hauntingAt)
**User Story:** 사용자로서, 오래 방치한 유령일수록 화면이 더 넓게 물들길 원한다.

#### Acceptance Criteria
1. 시스템은 product.md "번짐" 공식을 그대로 구현해야 한다 (GRACE_DAYS 7, 속도 possessing 0.022 / zombie 0.017 / wandering 0, spread 상한 1, spread = 1이면 `final: true`).
2. spread는 날짜에 대해 단조 증가(감소하지 않음)여야 하고 0~1 범위, 단계는 `maxStage`를 넘지 않아야 한다.
3. `today`가 `since`보다 이르면 `daysNeglected`는 0이어야 한다.

## Requirement 6 — 퇴마 제안 (exorcise)
**User Story:** 사용자로서, 유령을 없애려면 무엇을 고쳐야 하는지 복사 가능한 형태로 받고 싶다.

#### Acceptance Criteria
1. 시스템은 증거 코드별로 product.md "퇴마" 규칙에 맞는 `title`, `diff`(unified diff, `--- a/경로`, `+++ b/경로`, `@@` 헤더 포함), `note`, 그리고 확장이 바로 적용할 `edits`(줄 번호와 새 텍스트, 삭제는 null)를 만들어야 한다. 자동 적용이 위험한 경우(dead-path의 새 경로 선택, legacy-hook, legacy-agent (c))는 `edits`를 비운다.
2. `legacy-hook` diff는 tech.md 트리거 대응표로 옮긴 새 v1 파일(`--- /dev/null`, `+++ b/.kiro/hooks/<name>.json`)이어야 하고, `edits`는 비운다. `legacy-agent` (a)(b)는 `toolsSettings`에만 있던 금지 명령을 `permissions.rules` deny에 추가하고 `allowedTools`·`toolsSettings` 블록을 지우는 diff와 `edits`(자동 적용 가능), (c)는 `edits`를 비우고 `note`에 `/upgrade-agent <name>`.
3. 같은 입력이면 같은 출력이어야 한다.

## Requirement 7 — 스냅샷 도구 (scripts/snapshot.mjs)
**User Story:** 개발자로서, 로컬 git 저장소(이 저장소 포함)를 스냅샷 JSON으로 만들고 싶다. 도그푸딩 샘플과 웹 데모 샘플의 원천이다.

#### Acceptance Criteria
1. WHEN `node scripts/snapshot.mjs <repo> <out.json> <name>`을 실행하면 THEN 시스템은 `git ls-files`로 파일 목록, `.kiro/**`와 package.json 내용, `.kiro/**` 파일별 `git log -1 --format=%cs` 날짜를 담은 RepoSnapshot JSON을 써야 한다 (`source: 'local'`, 4번째 인자 `--demo`면 `isDemo: true`, `isDemo: false`, `scannedAt`: 오늘).
2. WHEN `npm run self-scan`을 실행하면 THEN 시스템은 이 저장소를 `src/samples/still-kiroween.json`으로 스냅샷한 뒤 `scripts/self-scan-summary.ts`(vite-node로 실행)가 스캐너로 그 JSON을 스캔해 유령마다 `파일 | 증거 코드 | 메시지` 한 줄을 출력해야 한다. 유령이 없으면 `All clear.`를 출력한다.
3. 커밋되지 않은 `.kiro` 파일은 날짜를 오늘로 쓴다.

## Requirement 8 — Kiro power 배포 (`power/`)
**User Story:** 다른 Kiro 사용자로서, 확장을 깔지 않아도 내 에이전트가 낡은 `.kiro` 규칙을 알아채고 고치는 법을 알았으면 한다.

#### Acceptance Criteria
1. 시스템은 `power/` 폴더에 Agent Plugins 형식의 Kiro power를 담아야 한다: `power/plugin.json`(필수 필드 `$schema`, `name`, `version`, `description`, `author.name`, `keywords`, 그리고 `repository`, `license: "MIT"`)과 `power/skills/exorcise-stale-rules/SKILL.md`.
2. `keywords`는 사용자가 실제로 쓸 말이어야 한다: steering, stale rules, .kiro cleanup, haunted, exorcise, spec tasks, hooks 등 5~10개.
3. SKILL.md는 product.md의 유령 판정 5종과 퇴마 규칙을 **사람이 손으로 따라 할 수 있는 점검 절차**로 옮겨야 한다(각 증거 코드마다: 찾는 법, 왜 위험한가, 고치는 법, 예시 1개). 확장 없이 에이전트가 파일을 읽고 판단하는 절차여야 하며, 코드 실행을 요구하지 않는다.
4. 판정 기준(GRACE_DAYS, 트리거 대응표)은 `src/scanner`의 상수와 같아야 한다. 테스트가 SKILL.md 본문에 그 값들이 들어 있는지 확인한다.

