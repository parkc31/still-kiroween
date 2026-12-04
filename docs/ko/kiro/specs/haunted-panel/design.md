# Design — haunted-panel (spec C)

## 파일 (spec C 소유)
```
index.html                    # 웹 데모 진입 (Vite)
src/main.ts                   # → src/panel/boot.ts 호출만
src/panel/
├── boot.ts                   # 모드 판별(host/web), 마운트
├── engine.ts                 # ★ 유일한 엔진 import 지점 (통합 전: fakes)
├── fakes.ts
├── state.ts                  # PanelState, reduce (순수)
├── derive.ts                 # 정렬, 지표, 문구 (순수)
├── hostBridge.ts             # HostToPanel/PanelToHost 어댑터
├── webDemo.ts                # 샘플 로드, rot 재생, 녹화 실행 재생기 (순수 + 타이머 주입)
├── urlParams.ts
├── ui/{header,pipeline,ghosts,detail,demoControls}.ts   # 상태 → HTML 문자열
└── styles.css                # 클레이 팔레트 CSS 변수 (둥근 모서리, 부드러운 그림자)
src/samples/{index.ts, haunted-demo.json, christmas-ready.json, runs/*.jsonl}
tests/panel/*.test.ts, e2e/panel.spec.ts, README.md
```

## 샘플 만들기
- `haunted-demo.json`은 손으로 쓰지 않는다. 사람이 `npm run demo-repo`로 만든 데모 git 저장소를 `node scripts/snapshot.mjs ../still-kiroween-demo src/samples/haunted-demo.json north-pole/gift-tracker --demo`로 스냅샷한다 (main 전용 작업). 통합 전에는 `fakes.ts`가 같은 모양의 작은 가짜 스냅샷을 쓴다.
- 기대 결과(haunted-demo): 유령 5개 — code-style.md(dead-path→api-dev, 그리고 always라 모든 에이전트), security-review.kiro.hook(legacy-hook, zombie), tester.json(legacy-agent (a): toolsSettings에만 npm publish 금지 → scary, →tester), api-style.md(zero-match, wandering), lint-on-save.json(broken-hook, wandering). healthy: testing.md, design.md.
- `runs/demo.jsonl`: 사람이 실제 파이프라인을 돌린 뒤 `.still-kiroween/events.jsonl`에서 일부를 복사 (main 전용 작업).

## 테스트
- 리듀서·derive·urlParams·webDemo·ui 문자열: 단위 테스트 (DOM 없음).
- property: rot 오프셋 단조 증가, exorcise→undo 원복.
- e2e는 main 전용.
