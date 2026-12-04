# Requirements — haunted-room (spec B)

## 소개
스캔 결과와 러너 상태를 크리스마스 오피스 장면으로 그리는 엔진. 공개 API는 `src/scene/index.ts`의 `createScene(canvas): SceneHandle` (`src/contracts.ts`).
이 spec은 화풍과 무관한 **엔진**(배치, 오염 필드, 실루엣 마스크, 캐릭터 상태 기계, 글리치, 퇴마 애니메이션)과 단순 도형 임시 skin `placeholder`를 만든다. 그림은 `src/contracts.ts`의 `Skin` 인터페이스로만 호출한다. 최종 클레이 skin은 spec E(`clay-skin`, 디자인 에이전트)가 병렬로 만든다.
동작 규칙의 원본: `.kiro/steering/product.md`("캐릭터", "번짐"), `design.md`("장면 동작"). 동작 예시: `docs/reference/ide-mockup/`.

## Requirement 1 — 엔진과 skin 분리
1. 엔진은 `src/contracts.ts`의 `Skin`으로만 그려야 한다 (SHALL). `createScene(canvas, skin?)`에서 skin이 없으면 placeholder.
2. 엔진 코드는 색 값이나 모양을 하드코딩하지 않아야 한다 (공포 팔레트는 `skin.horror`에서).
3. 실루엣은 skin.drawSilhouette 결과를 오프스크린에 그린 뒤 오염(dither/full) 셀 마스크로 잘라 합성한다.
4. `placeholder` skin은 둥근 사각형·원·선만으로 모든 Skin 메서드를 구현해야 한다.

## Requirement 2 — 배치
1. 에이전트 1~6명: 책상을 바닥에 균등 배치, 6명 초과는 6명 + "+N".
2. 규칙 소품: 유령 규칙마다 벽/선반 앵커에 겹치지 않게 배치 (steering=scroll, agent 프로필=board, hook=clock). 소품 수가 앵커보다 많으면 가장 심한 순으로 앵커를 채우고 나머지는 목록에만.
3. 각 에이전트의 자리, 캐릭터 사각형(보호 영역), 머리 위치(실 끝점, 배지 위치), 클릭 영역을 반환해야 한다. 서로 겹치지 않고 장면 안.

## Requirement 3 — 오염 필드 (순수 함수)
1. 입력: 소스 목록 `{x, y, spread}`(규칙 소품 위치), 보호 사각형, 셀 크기 4, 시간 위상, reducedMotion, final 여부.
2. 출력: 셀별 상태(none / warn / dither / full)와 오염 비율.
3. WHEN 모든 spread가 0이면 THEN 모든 셀은 none이어야 한다.
4. WHEN final이 아니면 THEN 보호 사각형과 겹치는 셀은 항상 none이어야 한다.
5. spread가 커지면 오염 셀 수는 줄지 않아야 한다 (같은 위상).
6. reducedMotion이면 디더 위상을 움직이지 않아야 한다.

## Requirement 4 — 실루엣
1. spread ≥ 0.15인 소스가 있으면 실루엣 위치를 계산한다: 소스 → 첫 빙의 대상 머리 쪽으로 spread에 비례해 이동.
2. 실루엣은 오염된(dither/full) 셀 안에서만 그린다. 보이는 비율은 spread에 비례해 늘어난다. reducedMotion이면 깜빡이지 않는다.

## Requirement 5 — 캐릭터 상태 기계
1. RunStatus.state → 캐릭터 상태: null/idle → seated, working → working(자리 주변 이동, 결정적 경로), done 전환 → celebrate 1.2초 후 seated, blocked/stalled → blocked(작은 유령), waiting → waiting.
2. 같은 입력 시퀀스와 시간이면 같은 위치여야 한다 (시드 고정).
3. 배지: run이 있으면 모델 이름, 빙의 대상이면 가끔 글자 흔들림.

## Requirement 6 — 빙의 실, 마지막 단계, 퇴마
1. 빙의 실: 규칙 소품 → 각 빙의 대상 머리. scary면 진하게.
2. final이면 모든 캐릭터에 글리치(빨강/청록 ±2.5 겹침, 배지 글자 일부 ▒░▓), 5% 어두운 프레임 (reducedMotion이면 끔).
3. 퇴마된 유령: 0.8초 동안 그 소스의 오염 셀이 바깥에서 안쪽으로 사라진 뒤 소스 제거.

## Requirement 7 — 컨트롤러
1. `createScene`: rAF 루프, devicePixelRatio 대응, update(state), onGhostClick, onAgentClick, getStats, destroy, 탭 숨김 시 정지.
2. 프레임 하나 계산(오염 필드 + 상태 기계)이 4ms 이하, 그리기 포함 12ms 이하 (480×300, 셀 4).
