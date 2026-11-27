# Design — ghost-scanner (spec A)

## 파일 구조 (spec A 소유)
```
src/scanner/
├── index.ts            # 공개 API: scan, hauntingAt, exorcise, GRACE_DAYS 등 상수
├── paths.ts            # normalizePath, isRuleFile, globMatchAny(picomatch, dot: true)
├── snapshot.ts         # normalizeSnapshot(s), buildSnapshot({...readFile}) — 둘 다 새 객체 반환
├── dates.ts            # daysBetween(a, b) — UTC 기준 정수 일수
├── frontmatter.ts      # splitFrontMatter(text) → { data, body, bodyStartLine }
├── parse/
│   ├── steering.ts     # parseSteering(path, text) → SteeringRule
│   ├── agents.ts       # parseAgents(snapshot) → AgentInfo[]
│   ├── hooks.ts        # parseHook(path, text) → HookRule
│   └── (tasks.ts 없음 — 2026-11-27 판정 교체로 spec 작업 목록은 판정하지 않는다)
├── detect/
│   ├── deadPath.ts
│   ├── manifestConflict.ts
│   ├── staleTasks.ts
│   ├── zeroMatch.ts
│   └── brokenHook.ts
├── possession.ts       # resolvePossession(rules, agents, files) → Map<ruleFile, agentId[]>
├── haunting.ts         # hauntingAt
└── exorcise.ts         # exorcise
scripts/snapshot.mjs     # Requirement 7 (순수 Node, 의존성 없이 child_process + fs)
scripts/self-scan-summary.ts  # vite-node로 실행: JSON 읽어 scan() 후 유령 요약 출력
tests/scanner/*.test.ts
tests/scanner/fixtures.ts   # 테스트용 스냅샷 빌더 makeSnapshot({...})
```

## 내부 타입 (scanner 내부 전용, contracts에 넣지 않음)
```ts
type Inclusion = 'always' | 'fileMatch' | 'manual' | 'auto';
interface SteeringRule { kind: 'steering'; path: string; inclusion: Inclusion; patterns: string[]; body: string; bodyStartLine: number; }
interface HookRule { kind: 'hook'; path: string; format: 'legacy' | 'v1'; enabled: boolean; triggers: string[]; whenLine?: number;
  scriptPaths: { path: string; line: number; excerpt: string }[]; }
interface AgentRule { kind: 'agent'; path: string; id: string; legacyKeys: ('toolsSettings' | 'allowedTools')[]; hasPermissions: boolean; legacyLine?: number; }
type Rule = SteeringRule | HookRule | AgentRule;  // legacy-agent 판정 때문에 에이전트도 규칙이다
type Detector = (rule: Rule, snap: NormalizedSnapshot) => Evidence[];
```

## 판정 세부
- **dead-path 토큰 추출**: 본문에서 fenced code block(```)은 제외. 인라인 백틱 `` `x` `` 중 `/`를 포함하거나 `.확장자`로 끝나는 것, `[t](상대경로)`, `#[[file:경로]]`. 제외: `http(s)://`, `*`, `{`, 공백 포함, `/`로 시작, `~`로 시작, `npm `·`git ` 같은 명령. 끝의 `/`는 디렉터리 → `files` 중 그 접두사로 시작하는 게 있으면 존재.
- 경로는 저장소 루트 기준으로 본다. `.kiro/steering/` 기준 상대 경로(`../`)로 시작하면 steering 폴더 기준으로 해석.
- **legacy-hook**: tech.md 트리거 대응표를 상수(`LEGACY_TRIGGERS`)로 옮긴다. `JSON.parse` 실패는 건너뜀. line = `"when"`이 나오는 줄.
- **legacy-agent**: JSON만 본다(`.md` 프로필은 대상 아님). line = (a)면 불일치 명령이 나오는 줄, 아니면 `toolsSettings` 또는 `allowedTools` 키가 처음 나오는 줄. 정규식→glob 변환은 `s.replace(/\.\*$/, '*')`만 한다(3.6.2 실측과 같은 규칙). 같은 에이전트에서 (a)가 하나라도 있으면 그 유령의 maxStage는 scary, 아니면 suspicious. 이 에이전트의 `AgentInfo`는 그대로 만든다(캐릭터는 자리에 있다).
- **zero-match**: picomatch, `{ dot: true }`. 패턴이 `/`를 포함하지 않으면 basename 매칭도 허용(`matchBase`처럼: `**/` 접두사 붙여 한 번 더 검사) — Kiro의 `*.ts`가 하위 폴더 파일과 맞는 동작을 흉내.
- **broken-hook**: v1 파일의 각 hook에서 `action.type === 'command'`인 `command` 문자열을 공백으로 나눠 스크립트 확장자 토큰(`.sh .mjs .js .ts .py`)을 찾는다. `bash x.sh`, `node scripts/a.mjs` 모두. `{{...}}` 토큰 제외.

## 빙의 알고리즘
1. agents = parseAgents(snapshot); 비면 기본 `kiro`.
2. 유령마다: wandering 또는 legacy-hook → []. legacy-agent → [그 에이전트 id].
3. steering 유령: resources glob이 ruleFile과 맞는 에이전트들 ∪ (always steering이면 기본 에이전트 + `.kiro/settings/cli.json`의 `chat.disableInheritingDefaultResources`가 true가 아닐 때 모든 커스텀 에이전트) ∪ (fileMatch이고 맞는 파일이 있으면 기본 에이전트). `ScanResult`에 상속 가정 여부를 노출할 필드는 없으므로, 패널은 스냅샷에 `.kiro/settings/cli.json`이 있는지로 "assumes default steering inheritance" 표시를 정한다.
4. `possesses`는 사전순 정렬.

## 번짐
```ts
const SPEED = { possessing: 0.022, zombie: 0.017, wandering: 0 };
spread = days <= GRACE ? 0 : Math.min(1, (days - GRACE) * SPEED[kind]);  // 소수 넷째 자리 반올림
final = spread >= 1;
```
단계는 product.md (spread 0 → cute, < 0.3 → suspicious, 그 외 scary, maxStage 상한).

## 퇴마 diff 형식
```
--- a/.kiro/steering/code-style.md
+++ b/.kiro/steering/code-style.md
@@ -2,1 +2,0 @@
-Shared helpers live in `src/legacy/helpers.ts`.
```
줄 번호는 파일 전체 기준(front matter 포함). dead-path는 해당 줄을 `-`로만 보여주고 `note`에 "Pick the new path or delete this line."

## 테스트 전략
- 판정기마다 양성/음성 예제 테스트 (fixtures.ts의 makeSnapshot).
- property-based (fast-check), `tests/scanner/properties.test.ts`:
  - P1 결정성: 임의 스냅샷에 대해 `scan(s)`를 두 번 하면 deep-equal.
  - P2 단조성: 임의 유령, 날짜 d1 ≤ d2 → spread(d1) ≤ spread(d2).
  - P3 상한: stage는 maxStage를 넘지 않고 0 ≤ spread ≤ 1, final ⇔ spread = 1.
  - P4 파일 추가 안전성: fileMatch 패턴과 맞는 파일을 `files`에 추가하면 그 규칙의 zero-match 증거는 사라진다.
  - P5 불변성: scan은 입력 스냅샷을 바꾸지 않는다 (structuredClone 비교).
- 임의 스냅샷 생성기(arbitrary)는 tests/scanner/arbitraries.ts.

## Kiro power (`power/`, Requirement 8)
- 형식은 kiro.dev/docs/powers/create 기준 (2026-11 확인). `plugin.json` 예:
```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "still-kiroween",
  "version": "1.0.0",
  "description": "Spot Kiro rules that look alive but no longer work (dead paths, pre-1.0 hooks, pre-V3 agents, zero-match steering) and exorcise them.",
  "author": { "name": "Park Chan" },
  "keywords": ["stale steering", "kiro cleanup", "haunted rules", "exorcise", "migrate hooks", "upgrade-agent", "steering drift"],
  "repository": "https://github.com/<owner>/still-kiroween",
  "license": "MIT"
}
```
- `repository`의 `<owner>`는 그대로 둔다(사람이 push 때 채운다).
- `SKILL.md`는 Agent Skills 형식: 맨 위 YAML front matter `name`, `description`(언제 쓰는지 한 문장), 본문은 영어.
- 사람이 Kiro IDE Powers 패널 → Add Custom Power → Import power from a folder 로 `power/`를 골라 시험한다(에이전트 작업 아님).

