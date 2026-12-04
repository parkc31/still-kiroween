# Requirements — clay-skin (spec E, 디자인 에이전트)

## 소개
`src/contracts.ts`의 `Skin`을 **소프트 3D 클레이** 화풍으로 구현한다. 담당: 디자인 에이전트 `design-dev` (GPT 모델).
기준: `.kiro/steering/design.md` "화풍 — 확정" 절, 참고 `docs/reference/style/styles.html`의 `D()`(출발점일 뿐, 그보다 훨씬 다듬는다).
이미지 파일 없이 Canvas 2D 코드로만 그린다 (그라데이션, 부드러운 그림자, 둥근 형태). 엔진(spec B)과 병렬로 진행하며 `Skin` 인터페이스로만 만난다.

## Requirement 1 — Skin 구현
1. `src/scene/skins/clay/index.ts`가 `Skin`의 모든 메서드를 구현해 `clay`를 내보낸다.
2. 공포 팔레트는 design.md 값 그대로 (`horror.levels`, `horror.accent`).
3. 모든 메서드는 같은 입력이면 같은 그림 (난수는 시드 고정, `c.t`로만 애니메이션). `reducedMotion`이면 움직임 최소.

## Requirement 2 — 캐릭터
1. 2.5등신 클레이 캐릭터. 포즈 5종(seated, working, celebrate, blocked, waiting)을 `frame` 0..1로 애니메이션.
2. 모델 계열별 포인트(design.md 표): Sol/Terra/Luna/기타, 모델 없음. 에이전트 순서별 모자 4종.
3. 60×80 논리 픽셀 안에 들어가고, 470px 폭 패널에서 서로 구분된다.

## Requirement 3 — 방과 소품
1. 배경: 벽, 바닥, 창(눈 내림), 트리와 전구(빛 번짐), 책상과 모니터.
2. 규칙 소품 3종(scroll, board, clock) × 단계 3종(cute/suspicious/scary 바램 정도) + 퇴마 진행도(`exorcise` 0..1에 반짝이며 복원).
3. 배지(모델 이름, glitch 0..1), 작은 유령, 실루엣(키 크고 마른 검은 형체 + 빨간 눈).

## Requirement 4 — 갤러리와 사람 확인
1. `src/scene/skins/clay/gallery.html`(+ `gallery.ts`): 캐릭터 4명 × 포즈 5종, 소품 3종 × 단계 3종, 배지·작은 유령·실루엣, 전체 방 3상태(평상시 / 번지는 중 / 마지막 단계 — 번짐은 `docs/reference/style/styles.html`의 haunt 방식으로 흉내).
2. Playwright로 갤러리 스크린샷을 `docs/design/gallery-<날짜>.png`에 저장하는 스크립트 `tests/skins/gallery.e2e.ts`(e2e 설정 재사용 불가하면 `node scripts/` 대신 vitest에서 생략하고 BLOCKED에 사람 확인 요청).
3. 성능: 전체 방 한 프레임 그리기 6ms 이하(480×300, DPR 2 기준 측정).

## Requirement 5 — 입체감 (2026-11-28 추가)
**배경:** "그냥 2D 같다"는 피드백. 진짜 3D로 바꾸지 않고 Canvas 2D 안에서 깊이를 만든다. 전환 여부는 G1에서 사람이 정한다.
1. 모든 형태는 design.md "입체감 레시피" 1~4(키 라이트 일관, 접지 그림자, 림 라이트, 겹침 그림자)를 따라야 한다 (SHALL). 외곽선은 쓰지 않는다.
2. 배경과 전경은 `c.t`에 맞춰 서로 반대로 ±0.6 논리 픽셀 이내로 천천히 움직여야 한다(시차). WHEN `reducedMotion`이면 THEN 움직이지 않아야 한다. 같은 `c.t`면 같은 그림이어야 한다.
3. 전구와 모니터 화면 주변에 반경 12 논리 픽셀 이내의 빛 번짐이 있어야 한다.
4. `shapes.ts`의 `softShadow()`, `rimLight()`, `glow()`가 이 효과를 한 곳에서 만들고, 다른 파일은 직접 그라데이션을 새로 만들지 않는다 (질감 일관성).
5. 입체감 요소를 넣어도 6ms 성능 한도(Requirement 4.3)를 지켜야 한다.
6. 평가 루프: 필수 작업이 끝나면 하네스가 평가자(reviewer)를 불러 `docs/design/RUBRIC.md`로 채점한다. 4개 기준 모두 4점 이상이면 통과, 아니면 "고칠 것"이 작업 `9.N`으로 추가된다(최대 3회). 이 작업의 `고칠 것` 밖은 건드리지 않는다.
