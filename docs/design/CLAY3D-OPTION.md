# 3D 옵션 (clay3d) — G1에서 사람이 정하는 선택지

> 2026-11-28 피드백: "보여지는 걸 3D로 하면 좋겠다."
> 현재 확정안은 **Canvas 2D로 그린 클레이**다(`Skin` 인터페이스, spec `clay-skin`). 입체감 요소(키 라이트·접지 그림자·림 라이트·시차·글로우)를 spec에 넣었고, 평가자 루프가 채점한다.
> 이 문서는 "그래도 부족하면 어떻게 진짜 3D로 가나"를 **미리 정리**해 두는 것이다. 기본은 하지 않는다.

## 결정 시점과 기준 (G1, 12/2 저녁)
`docs/design/gallery-eval-*.png`와 `src/scene/skins/clay/gallery.html`을 본다.
| 보이는 것 | 결정 |
|---|---|
| 평가자 4기준 모두 ≥ 4, 사람이 봐도 입체적 | **2D 확정. 이 문서는 닫는다.** |
| depth만 계속 3 이하, 나머지는 괜찮음 | **부분 3D**(아래 단계 1)를 별도 worktree에서 시도 |
| 전반적으로 평평하고 시간이 남음 (크레딧 여유, 12/3 낮 이전) | 부분 3D 후 캐릭터까지 확장(단계 2)은 **하지 않는다** — 동결 임박 |
| 크레딧이 모자라거나 12/3 정오 이후 | 2D로 제출. 시도하지 않는다 |

## 왜 통째로 3D 전환은 권하지 않나 (검증된 사실 / 미확인)
- **확인함:** `Skin` 인터페이스는 요소별 2D 그리기(`CanvasRenderingContext2D`)다. 장면 전체를 3D로 렌더하려면 인터페이스와 `contracts.ts`가 바뀌고, spec B(엔진)·C·E가 모두 영향받는다.
- **확인함:** 공포 오염은 4×4 격자 후처리(design.md)라서 기본 그림이 2D든 3D든 그대로 얹힌다. → 3D로 가도 공포 쪽은 안 바뀐다.
- **확인함:** 에이전트는 `npm install`·`package.json` 수정이 금지라 `three`는 사람이 먼저 추가해야 한다.
- **확인함:** 단위 테스트(vitest, node 환경)에는 WebGL이 없다. 3D 코드는 Playwright 브라우저로만 검증된다.
- **미확인:** Kiro IDE 웹뷰에서 WebGL이 동작하는지. (VS Code 계열 웹뷰는 보통 되지만 Kiro에서 직접 확인한 적 없음.)
- **미확인:** 무료·저가 모델이 절차적 3D 캐릭터를 얼마나 잘 만드는지. 평가자 루프가 있어도 3회 안에 수렴한다는 보장은 없다.
- **미확인:** Three.js를 넣었을 때 웹 데모 번들 크기와 로딩 시간. (G1에서 측정.)

## 단계 1: 부분 3D — "구워서 붙이기" (인터페이스 변경 없음)
정적인 것만 3D로 한 번 렌더해 그림 조각(sprite)으로 만들고, 기존 `Skin` 메서드가 그 조각을 `drawImage`로 그린다.
- **3D로 굽는 것:** 방 배경(벽·바닥·창), 책상, 트리, 규칙 소품 3종 × 단계 3종 = 약 12~15장. 시작 때 한 번 렌더 → 캐시.
- **그대로 2D인 것:** 캐릭터(포즈 애니메이션 5종 × 모자 4종 × 모델 장식 때문에 굽는 조합이 너무 많음), 배지, 실루엣, 작은 유령.
- **조명 맞추기:** 3D 방의 키 라이트(위 왼쪽)와 2D 캐릭터의 그라데이션 방향을 같게 해서 이질감을 줄인다. 이질감이 크면 평가자의 craft 점수가 깎인다.
- **결정성:** 렌더 입력(카메라, 조명, 시드)을 고정해 같은 입력 → 같은 이미지.
- **되돌리기:** `clay3d`는 `clay`와 같은 `Skin`이라 `createScene(canvas, skin)`에서 갈아 끼우기만 하면 된다. 실패하면 `clay`로 제출.

### 활성화 절차 (사람, 약 20분)
1. `npm install three` 와 `npm install -D @types/three` (사람이 직접. `scripts/human.sh "G1: three 추가"`로 기록).
2. 아래 spec 초안을 `.kiro/specs/clay3d/`로 옮긴다: `requirements.md`, `tasks.md` (이 문서 맨 아래).
3. `.kiro/agents/design-dev.json`을 복사해 `design3d-dev.json`으로 만들고 `fs_write` 허용을 `src/scene/skins/clay3d/**`, `tests/skins3d/**`, `docs/design/**`로 바꾼다.
4. `scripts/pipeline.conf`에 한 줄: `clay3d  design3d-dev  <모델ID>  <표시 이름>`, `DESIGN_EVAL_SPECS="clay-skin clay3d"`.
5. `scripts/worktrees.sh`를 다시 돌려 worktree를 만들고, `scripts/kiro-loop.sh clay3d`.
6. 12/3 정오까지 평가자가 통과시키지 못하면 포기하고 `clay`로 간다.

### WebGL 확인 (G1, 1분, 미검증 절차)
Kiro IDE에서 아무 웹뷰(예: Welcome 페이지)를 연 상태로 명령 팔레트 → `Developer: Open Webview Developer Tools` → 콘솔에 `!!document.createElement('canvas').getContext('webgl2')` 입력. `true`면 가능. 명령이 없으면 "확인 불가"로 적고 웹 데모에서만 3D를 쓴다.

## spec 초안 (활성화할 때 `.kiro/specs/clay3d/`로 복사)

### requirements.md
```markdown
# Requirements — clay3d (선택 spec)
## 소개
`clay`와 같은 `Skin` 인터페이스를 구현하되, 방 배경·책상·트리·규칙 소품은 Three.js로 한 번 렌더해 캐시한 그림 조각을 쓴다. 캐릭터·배지·실루엣·작은 유령은 `clay`의 구현을 재사용한다.
## Requirement 1 — 인터페이스 호환
1. `src/scene/skins/clay3d/index.ts`가 `Skin`을 구현해 `clay3d`를 내보내야 한다 (SHALL). `src/contracts.ts`는 바꾸지 않는다.
2. 캐릭터·배지·실루엣·작은 유령 메서드는 `src/scene/skins/clay`의 것을 호출해야 한다.
## Requirement 2 — 구워서 쓰기
1. 시작할 때 방 배경, 책상, 규칙 소품 3종 × 단계 3종을 오프스크린 WebGL로 렌더해 캐시해야 한다. 이후 그리기는 `drawImage`만 쓴다.
2. 렌더 입력(카메라, 조명, 재질, 시드)은 상수여야 하고, 같은 입력은 같은 이미지여야 한다.
3. WebGL을 쓸 수 없으면 `clay`로 자동 대체해야 한다 (예외를 던지지 않는다).
## Requirement 3 — 조명 일치
1. 3D 조명의 키 라이트는 위 왼쪽이고, `clay` 캐릭터의 그라데이션 방향과 일치해야 한다.
## Requirement 4 — 성능과 크기
1. 시작 렌더(모든 조각)는 800ms 이하, 프레임당 그리기는 `clay`와 같은 6ms 이하여야 한다.
2. 웹 데모 번들은 `three` 추가로 늘어난 크기를 `docs/design/clay3d-bundle.md`에 기록한다.
```

### tasks.md
```markdown
# Implementation Plan — clay3d
> 규칙: `.kiro/steering/autonomy.md`. 소유: `src/scene/skins/clay3d/**`, `tests/skins3d/**`, `docs/design/**`.
- [ ] 1. 렌더 도우미 (`bake.ts`): 오프스크린 WebGL 렌더러 생성, 장면 → 캔버스, WebGL 불가 감지
  - 검증: `npx vitest run tests/skins3d/bake.test.ts`
- [ ] 2. 클레이 재질·조명 상수 (`look.ts`)와 방/책상/트리 모델 (`room3d.ts`)
  - 검증: `npx vitest run tests/skins3d/room3d.test.ts`
- [ ] 3. 규칙 소품 3종 × 단계 3종 (`props3d.ts`)
  - 검증: `npx vitest run tests/skins3d/props3d.test.ts`
- [ ] 4. `index.ts` 조립(캐릭터 등은 `clay` 재사용) + 폴백
  - 검증: `npx vitest run tests/skins3d/index.test.ts`
- [ ] 5. 갤러리에 `clay`와 `clay3d` 나란히 보기 (`gallery3d.html`)
  - 검증: `npm run build`
```
