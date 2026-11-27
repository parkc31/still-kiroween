# Design — haunted-room (spec B)

## 파일 (spec B 소유)
```
src/scene/
├── index.ts            # createScene — DOM/캔버스는 여기만
├── skins/placeholder/  # 임시 skin (도형만)
├── layout.ts           # computeLayout(agents, ghosts) → Layout
├── field.ts            # computeField(...) → { cells: Uint8Array, ratio }  (0 none,1 warn,2 dither,3 full)
├── silhouette.ts       # silhouetteAt(...) 위치 + 오염 마스크 합성
├── actors.ts           # 캐릭터 상태 기계 stepActors(prev, runtimes, dt, seed)
├── glitch.ts           # 글리치 파라미터 (결정적, 시드)
├── exorcismFx.ts       # 퇴마 애니메이션 진행도
├── rng.ts              # mulberry32
├── render.ts           # renderFrame(ctx, state, fx, skin) — 그리기 순서 고정
└── demo-state.ts       # 개발용 SceneState 4종 (유령 0 / 번지는 중 / 실루엣 / 마지막 단계)
tests/scene/*.test.ts
```

## 흐름
`index.ts` 매 프레임: `stepActors` → `computeField` → `renderFrame`(skin으로 그리기, 오염 셀은 아래 픽셀을 읽어 공포 팔레트로 칠함) → 히트박스·비율 저장.
오염 칠하기만 canvas 픽셀 접근이 필요하므로 render.ts에 둔다. field/actors/silhouette/glitch는 순수 함수(node 테스트).

## 오염 필드 계산
- 소스 반경 `R = spread × hypot(480, 300)`. 셀 중심 `d = hypot(dx, dy × 1.15)`, `e = R − d`. 여러 소스는 max(e).
- `e ≥ 12` full, `0 ≤ e < 12` dither(Bayer[(row+phase)%4][col%4] < e × 1.4 이면 dither 아니면 none), `−14 < e < 0` warn(Bayer < (e+14) × 0.6), 그 외 none.
- 보호: final=false면 보호 사각형과 겹치는 셀 none.

## 테스트
- field (property): Q1 spread 0 → 전부 none, Q2 spread 단조 → 오염 수 단조, Q3 final=false면 보호 셀 none.
- actors: 상태 전이 표, 결정성.
- layout (property): 1..10명 + 0..8 유령 → 겹침 없음, 장면 안.
- render: demo-state 4종이 placeholder skin으로 예외 없이 그려짐 (node에서는 가짜 2D context 객체로 호출 횟수 검사).
- perf: computeField + stepActors 200회 평균 ≤ 4ms.
