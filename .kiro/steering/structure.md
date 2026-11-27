---
inclusion: always
name: structure
description: 폴더 구조와 spec별 소유 파일 (v2). 병렬 worktree에서 같은 파일을 고치지 않기 위한 규칙.
---

# 저장소 구조와 소유권 (v2)

```
still-kiroween/
├── .kiro/                        # steering, specs, agents, hooks (절대 gitignore 금지)
│   └── specs/
│       ├── ghost-scanner/        # A  판정 엔진
│       ├── haunted-room/         # B  장면 엔진 + skin
│       ├── haunted-panel/        # C  패널 UI + 웹 데모
│       ├── kiro-extension/       # D  Kiro IDE 확장 호스트
│       └── clay-skin/            # E  클레이 화풍 그림 (디자인 에이전트)
├── src/
│   ├── contracts.ts              # 공유 계약 (사람만 수정)
│   ├── scanner/                  # A
│   ├── scene/                    # B   (skins/placeholder/ 포함, skins/clay/ 제외)
│   ├── scene/skins/clay/         # E
│   ├── panel/                    # C   (패널 앱, 웹 데모 진입점, 메시지 어댑터)
│   ├── samples/                  # C   (still-kiroween.json은 self-scan이 생성)
│   └── extension/                # D   (vscode import는 여기만)
├── tests/{scanner,scene,panel,extension,skins}/   # 각 spec (skins = E)
├── e2e/                          # C
├── index.html                    # C (웹 데모 진입)
├── scripts/
│   ├── snapshot.mjs, self-scan-summary.ts  # A
├── power/                        # A  Kiro power (plugin.json + skills/)
│   ├── build-ext.mjs             # D
│   └── *.sh, pipeline-report.mjs, make-demo-repo.sh, pipeline.conf   # 사람 (수정 금지)
├── .still-kiroween/              # 러너 상태(runs/*.json, events.jsonl). git 무시
└── docs/
    ├── AUTONOMY.md               # 사람용 런북
    ├── PIPELINE_REPORT.md        # 자동 생성 (npm run report)
    ├── blog/                     # 블로그 재료 (JOURNAL.md 등)
    ├── kiro-usage/<브랜치>.md     # Kiro 활용 기록
    ├── decisions-auto.md, contract-changes.md   # append only
    └── reference/                # 목업·스크린샷 (읽기 전용)
```

## 소유권 규칙
- 자기 spec 폴더만 쓴다. 다른 spec의 코드는 **`src/contracts.ts` 타입으로만** 의존한다.
- C와 D는 통합 전까지 가짜 구현으로 개발한다: C는 `src/panel/fakes.ts`(가짜 scan/scene), D는 `src/extension/fakes.ts`(가짜 scan) + 패널 대신 빈 웹뷰. 실제 import 교체는 "(main 전용)" 작업에서 `src/panel/engine.ts`, `src/extension/engine.ts` 한 파일씩만 바꾼다.
- 여러 spec이 같이 쓰는 파일은 append only: `docs/decisions-auto.md`, `docs/contract-changes.md`, `BLOCKED.md`.
- `package.json`은 사람만 고친다. 스크립트가 필요하면 BLOCKED에 요청.
