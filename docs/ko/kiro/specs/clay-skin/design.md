# Design — clay-skin (spec E)

## 파일 (spec E 소유)
```
src/scene/skins/clay/
├── index.ts          # export const clay: Skin
├── palette.ts        # design.md 팔레트 상수, 모델 계열 → 포인트 색/장식
├── shapes.ts         # 클레이 기본 도형: blob(), pill(), ball(), softShadow(), highlight()
├── room.ts           # drawBackground, drawDesk
├── props.ts          # drawProp (scroll/board/clock × stage × exorcise)
├── agent.ts          # drawAgent (포즈 5종, 모자 4종, 모델 장식)
├── ghost.ts          # drawMiniGhost, drawSilhouette
├── badge.ts          # drawBadge (glitch 문자 치환은 시드 고정)
├── gallery.ts        # 갤러리 구성
└── gallery.html
tests/skins/*.test.ts  # 가짜 2D context(호출 기록)로 메서드별 호출·결정성 검사
docs/design/           # 갤러리 스크린샷, 디자인 메모
```

## 원칙
- 도형 함수(shapes.ts)를 먼저 만들고 모든 그림은 그 조합으로 → 질감 일관성.
- 모델 계열 판별: 이름에 "Sol"/"Terra"/"Luna" 포함 여부, 그 외 "other", null이면 장식 없음. "other"는 첫 단어 해시로 목도리 4색(코랄·보라·민트·호박) 중 하나 — 결정적이어야 한다(같은 이름 → 같은 색, 테스트로 고정).
- 테스트는 그림의 "모양"이 아니라 결정성, 예외 없음, 호출 범위(캔버스 밖으로 안 그림), 성능을 본다. 아름다움은 사람이 갤러리로 판단.

## 입체감 (Requirement 5)
- `shapes.ts`가 `softShadow(c, x, y, w, h, alpha)`, `rimLight(c, path, strength)`, `glow(c, x, y, r, color)`를 내보낸다. 모든 파일은 이것만 쓴다.
- 시차: `room.ts`가 `parallax(t)`를 계산해 배경 레이어 `+dx`, 전경 레이어 `-dx`로 그린다. `dx = 0.6 * sin(t / 1300)` (reducedMotion이면 0).
- 갤러리(`gallery.ts`)에 "입체감 확대" 구역을 둔다: 모니터·캐릭터·트리를 4배 확대해 그림자·림 라이트·글로우를 평가자가 눈으로 확인할 수 있게.

## 테스트
- 결정성: 같은 인자 두 번 → 같은 호출 기록.
- 경계: 캐릭터 그리기 호출 좌표가 60×80 상자 안.
- 성능: 전체 방 + 캐릭터 4 + 소품 3 그리기 200회 평균 ≤ 6ms (가짜 context 기준 상대 측정).
