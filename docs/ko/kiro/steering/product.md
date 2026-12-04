---
inclusion: always
name: product
description: Still Kiroween v2 제품 정의. 형태(Kiro IDE 확장 + 웹 데모), 유령 판정, 빙의, 번짐, 캐릭터, 퇴마, 범위. 기능 판단이 애매하면 이 파일이 기준.
---

# Still Kiroween — 제품 정의 (v2, 2026-11-26 확정)

## 한 줄
Kiro 에이전트를 몰래 잘못 이끄는 `.kiro`의 낡은 규칙을 크리스마스 오피스의 유령으로 보여주고,
방치할수록 그 규칙 자리부터 공포가 번져나가는 **Kiro IDE 확장**.
- Tagline: "Your .kiro is haunted. The longer October's rules linger, the scarier Christmas gets."
- 카테고리: Kiroween 2026 Costume Contest

## 프로젝트 목적 (왜 만드나)
1. Kiro 개발자가 낡은 규칙을 에이전트가 틀리기 **전에** 고치게 한다.
2. 이 앱 자체를 **통제된 Kiro 에이전트 파이프라인**(spec + steering + 권한 규칙 + 무인 루프)으로 만들고, 그 통제를 숫자로 증명한다 (`docs/PIPELINE_REPORT.md`).
3. 제품과 만든 방식이 같은 주제를 말한다: "규칙이 에이전트를 조종한다" ↔ "규칙으로 에이전트를 통제했다".

## 형태
| 표면 | 내용 | 누구용 |
|---|---|---|
| Kiro IDE 확장 (본체) | 사이드 패널(장면 + 에이전트 + 유령 목록) · 편집기 진단(물결 밑줄, 호버 근거) · Quick Fix "Exorcise" · 상태 표시줄 | Kiro 개발자 |
| 웹 데모 | 같은 패널을 정적 웹으로. 내장 샘플 + 녹화된 파이프라인 실행 재생 + "Let it rot" 재생 버튼 | 심사위원 (URL 조건) |
- 프롬프트 입력은 Kiro IDE 자체 채팅창을 쓴다. 확장에 프롬프트 창을 만들지 않는다.

## 핵심 원칙 (충돌하면 위가 이긴다)
1. **화면은 거짓말하지 않는다.** 증거 없는 규칙은 유령이 아니다. 정상 에이전트는 마지막 단계 전까지 오염되지 않는다. 근거 원문은 항상 볼 수 있다.
2. **공포는 경보다.** 무서운 연출은 진짜 문제가 오래 방치됐다는 뜻일 때만 쓴다.
3. **결정적이다.** 같은 스냅샷 + 같은 날짜 = 같은 유령·같은 번짐. 계산 코드에 `Date.now()`, `Math.random()` 금지 (연출 난수는 시드 고정).
4. **서버·API 키·AI 호출 없음.** 확장은 로컬 파일만, 웹 데모는 정적 호스팅만.

## 유령 판정 (이 5개만) — "죽었는데 살아 있는 척하는 규칙"
2026-11-27 변경: 파일은 그대로 있는데 실제로는 작동하지 않는 규칙만 잡는다. 근거는 Kiro 공식 문서(tech.md "Kiro 형식 변경" 표).
| 코드 | 유령 종류 | 판정 | 최대 단계 |
|---|---|---|---|
| `dead-path` | possessing | steering이 가리키는 상대 경로(백틱 경로, 상대 링크, `#[[file:...]]`)가 없음 → 에이전트가 없는 파일을 따르라는 지시를 받는다 | scary |
| `legacy-hook` | zombie | `.kiro/hooks/*.kiro.hook`(Kiro 1.0 이전 형식)이고 켜져 있음(`enabled`가 false 아님), `userTriggered` 아님 → Kiro IDE 1.0은 마이그레이션을 요구하고, CLI V3는 `.kiro/hooks/*.json`(v1)만 읽는다 | scary |
| `legacy-agent` | zombie | `.kiro/agents/*.json`에 `toolsSettings`나 `allowedTools`가 남아 있음. Kiro CLI 3.6+는 이런 프로필을 첫 로드 때 V3로 자동 변환하지만 예전 블록을 지우지 않고, V3·IDE 1.0은 `toolsSettings`를 읽지 않는다. **`toolsSettings`의 금지 명령 중 `permissions` deny에 없는 것이 있으면 "금지라고 적혀 있지만 실제로는 허용"** → scary. 그 밖(내용 일치, 또는 `permissions`가 아직 없어 다음 로드 때 자동 변환될 예정) → suspicious | 경우에 따라 |
| `zero-match` | wandering | `inclusion: fileMatch` 패턴과 맞는 파일 0개 → 절대 로드되지 않는 규칙 | suspicious |
| `broken-hook` | wandering | v1 hook(`.kiro/hooks/*.json`)이 가리키는 스크립트가 없음 | suspicious |
- 판정 대상 규칙 파일: `.kiro/steering/*.md`, `.kiro/hooks/*`, `.kiro/agents/*.json`. spec 작업 목록은 판정하지 않는다.
- 오래됐다는 이유만으로 유령을 만들지 않는다. 의미 충돌(어떤 도구를 쓰라는지 등)은 잡지 않는다.
- 꺼진 hook(`enabled: false`)은 살아 있는 척하지 않으므로 유령이 아니다.

## 빙의
- 에이전트 = `.kiro/agents/*.json|*.md`. 없으면 기본 `kiro` 하나.
- 규칙 → 에이전트: (1) 에이전트 `resources`의 `file://` glob이 규칙 파일과 맞으면 빙의. (2) 기본 에이전트는 always steering, 맞는 파일이 있는 fileMatch steering에 빙의. (3) always steering은 모든 커스텀 에이전트에도 빙의한다 — 커스텀 에이전트는 기본으로 steering을 상속하기 때문(문서). 단 `.kiro/settings/cli.json`에 `"chat.disableInheritingDefaultResources": true`가 있으면 상속하지 않으므로 resources에 적힌 것만 빙의한다. 이 파일이 없을 때만 패널에 "assumes default steering inheritance"를 작게 표시한다. (4) `legacy-agent`는 그 에이전트 자신에게 빙의한다(그 캐릭터가 좀비). (5) `legacy-hook`과 wandering은 아무에게도 빙의하지 않는다.

## 캐릭터 (에이전트)
- `.kiro/agents`에 정의된 에이전트가 **항상** 캐릭터로 자기 자리에 있다 (누구나 설치 즉시 의미 있는 화면).
- `scripts/kiro-loop.sh`가 그 에이전트를 돌리는 중이면 (`.still-kiroween/runs/*.json`) 캐릭터가 일어나 움직이고, 머리 위에 **모델 배지**(예: GPT-5.6 Sol)가 뜬다. 병렬 루프 수만큼 동시에 움직인다.
- 작업 완료 → 기뻐하는 짧은 연출. BLOCKED/stalled → 그 캐릭터에 작은 유령이 붙음.
- Kiro IDE 일반 채팅 세션은 추적하지 않는다 (확장이 알 공개 통로가 없음).

## 번짐 (haunting)
- `days` = 오늘 − 규칙 파일 마지막 수정일 (0 미만이면 0). `GRACE_DAYS = 7`.
- 속도(일당 spread 증가): possessing 0.022, zombie 0.017, wandering 0. `spread = days <= 7 ? 0 : min(1, (days − 7) × speed)`.
  - 대략: possessing은 방치 52일, zombie는 66일에 마지막 단계(spread 1).
- 단계: wandering은 `days <= 7 ? cute : suspicious`. 나머지는 spread 0 → cute, < 0.3 → suspicious, 그 외 scary. 최대 단계를 넘지 않는다.
- **번짐의 시작점은 유령 규칙이 놓인 소품 자리** (벽의 두루마리 등). 에이전트 자리가 아니다.
- 빙의된 에이전트에게는 규칙 소품에서 이어진 가는 오염된 실이 연결되고, 모델 배지가 가끔 깨져 보인다. 몸은 깨지지 않는다.
- 정상 에이전트는 spread < 1이면 절대 오염되지 않는다.
- 오염 영역 안의 깨진 틈으로 **실루엣**(어떤 에이전트도 아닌 "썩음" 자체)이 보인다. spread가 클수록 자주·또렷하게·에이전트 쪽으로 다가온다.
- **마지막 단계**(spread = 1): 방 전체가 무너지고 그때만 모든 캐릭터가 글리치로 깨진다. 목록에는 정상 에이전트에 "Not directly affected"를 텍스트로 계속 표시한다.
- 확장에서는 진짜 오늘 날짜. 웹 데모는 샘플의 `scannedAt` + "Let it rot" 재생(0 → 마지막 단계를 20초에).

## 퇴마 (exorcism)
- 증거 코드별 제안: dead-path(줄 삭제 + 새 경로 고르라는 주석), legacy-hook(v1 JSON으로 옮긴 새 파일 내용 diff + "또는 Agent Hooks 패널의 업그레이드 배지"), legacy-agent(`toolsSettings`에만 있는 금지 명령을 `permissions.rules` deny로 옮기고 `allowedTools`·`toolsSettings` 블록을 지우는 diff — 자동 적용 가능. `permissions`가 아직 없으면 "`/upgrade-agent <name>` 또는 다음 로드 때 자동 변환, 생성된 권한 검토" note), zero-match(패턴 삭제 제안), broken-hook(경로 줄 표시).
- 확장: Quick Fix로 실제 파일 편집 (사용자가 누르는 동작). 웹 데모: 세션 안에서만 사라지고 diff 복사.
- 퇴마 연출: 깨진 조각이 거꾸로 맞춰지며 그 자리만 크리스마스로 돌아온다.

## 화풍
**확정 (2026-11-27): 소프트 3D 클레이 + 벅샷 룰렛식 공포.** 세부는 design.md. 세부 에셋은 디자인 에이전트(spec `clay-skin`)가 만들고 사람이 G1에서 갤러리로 확인한다.

## 샘플 / 데모 저장소
1. `haunted-demo` — 데모용 가짜 저장소(유령 5종: code-style.md dead-path→api-dev, security-review.kiro.hook legacy-hook, tester.json legacy-agent(toolsSettings에만 `npm publish` 금지 → 실제로는 허용)→tester, api-style.md zero-match, lint-on-save.json broken-hook). 화면에 "Demo" 표시. `scripts/make-demo-repo.sh`가 커밋 날짜를 과거로 맞춘 실제 git 저장소로도 만든다 (확장 영상 촬영용).
2. `christmas-ready` — 유령 0개.
3. `still-kiroween` — 이 저장소 자체(도그푸딩). 실제 결과만, 조작 금지.

## 범위
- **Must:** 확장(패널·진단·호버·Quick Fix·상태 표시줄·러너 상태 감시), 장면(캐릭터·번짐·실루엣·마지막 단계·퇴마 연출), 판정 5종, 빙의, 웹 데모(샘플 3 + 녹화 실행 재생 + Let it rot), `.vsix` 패키징, 파이프라인 리포트
- **Should:** Open VSX 게시, 데모 녹화용 URL 파라미터
- **Won't:** 확장 안의 프롬프트 창, Kiro 일반 채팅 추적, ACP 라이브 모드, 터미널 버전, 타임머신 슬라이더, AI 호출, 사운드, 방 여러 개, 서버
