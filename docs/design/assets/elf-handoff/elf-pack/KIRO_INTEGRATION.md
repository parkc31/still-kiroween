# Kiro 통합 프롬프트 — 마스코트 3종 → 엘프 8명

**언제:** Gate 2(앉은 자세 8장)가 오면 1단계만, 40장이 다 오면 2~4단계.
**누가:** 지금 장면을 고치는 **Sol 세션에서, 진행 중인 단계를 커밋한 뒤** 이어서 붙인다. `src/scene/skins/clay-image/`와 `actorLayer.ts`가 Sol의 단계 4·6과 겹치므로 다른 세션·worktree에서 동시에 돌리지 않는다.
**사람이 먼저:** 받은 이미지를 `docs/design/assets/elf-handoff/raw/`에 이름 그대로 넣는다(`elf-<name>-<pose>.png`).

---

## 프롬프트 (Sol)

```
다음 작업: 캐릭터를 마스코트 3종(quill/pebble/spark)에서 독자 엘프 8명으로 바꾼다.
먼저 읽기: docs/design/assets/elf-handoff/ELF_BRIEF.md, docs/design/assets/elf-handoff/elf-pack/README.md,
src/scene/skins/clay-image/{library,urls,mascots,agent,index}.ts, src/scene/hauntedLayer.ts, src/scene/horrorDither.ts, src/scene/possessedEyes.ts

입력: docs/design/assets/elf-handoff/raw/elf-<name>-<pose>.png
name ∈ holly, fir, clove, frost, plum, pip, bell, snow / pose ∈ seated, working, celebrate, blocked, waiting
(지금 있는 것만 처리하고, 없는 포즈는 seated로 대신한다 — 1단계에서는 seated만 있다)

1단계. 에셋 정리 스크립트 (새 파일 scripts/assets/prepare-elves.mjs, 의존성 추가 금지 — @playwright/test의 chromium 캔버스 또는 순수 PNG 처리로)
- 배경 제거: 알파가 있으면 그대로, 없으면 순수 마젠타(#FF00FF) 키잉, 흰 배경이면 가장자리에서 시작하는 flood fill로만 지운다(엘프 안쪽 크림·흰색은 남는다). 가장자리 1px 반투명 처리.
- 정렬: 256×384, 불투명 영역의 발 바닥을 아래에서 16px 위 기준선에 맞추고 가로 중앙. celebrate만 12px 띄운다.
- 크기 통일: 8명의 seated 머리 폭(귀 제외 추정이 어려우면 불투명 영역 폭)을 같게 맞추는 배율을 엘프별로 하나 정해 그 엘프의 5포즈에 똑같이 적용한다.
- 눈 찾기: 얼굴 영역에서 가장 어두운 원형 점 두 개의 중심을 찾아 elf-eyes.json에 기록한다({name: {pose: [[x,y],[x,y]]}}). Clove는 안경 테 안쪽 점이다.
- 고리 찾기: 모자 오른쪽 작은 고리 중심을 찾아 elf-loops.json에 기록한다. 못 찾으면 null.
- 결과: src/scene/skins/clay-image/assets/elf-<name>-<pose>.png, elf-eyes.json, elf-loops.json
- 확인용: docs/design/elves/debug-<name>.png — 5포즈를 나란히 놓고 기준선, 눈 점(빨간 십자), 고리(초록 원)를 그린 이미지. 직접 보고 틀린 값이 있으면 JSON을 손으로 고치고 그 사실을 보고한다.

2단계. 엘프 연결
- library.ts/urls.ts: FAMILIES를 8명으로, 에셋 이름 elf-<name>-<pose>. 마스코트 3종 파일과 *-haunted.png는 번들에서 뺀다(파일 삭제는 하지 말고 import만 제거).
- mascots.ts → elves.ts:
  - 에이전트 → 엘프: 에이전트 id를 정렬한 순서대로 8명을 배정한다(같은 저장소에서 늘 같은 엘프, 8명까지 겹치지 않음, 9명째부터 순환). 모델 이름으로 엘프를 고르지 않는다.
  - 눈 좌표와 고리 좌표는 elf-eyes.json, elf-loops.json에서 읽는다.
  - 모델 참: Sol/Terra/Luna면 ornament-sun/leaf/moon을 고리에 건다. 다른 모델은 참 없음(모델 배지는 기존대로).
- 공포 변형은 파일이 아니라 실행 중에 만든다: 각 엘프 이미지를 로드한 뒤 한 번만 오프스크린 캔버스에서 quantizeHorror(새 4톤)로 변환해 캐시한다. 알파·크기·위치는 원본과 같게. hauntedLayer.ts의 셀 클리핑은 그대로 쓴다.
- 붉은 눈(possessedEyes)은 elf-eyes.json 좌표에 그린다.

3단계. 테스트
- 배정: 같은 입력 → 같은 엘프, 8명까지 중복 없음, 정렬 순서가 바뀌어도 id 기준으로 같은 결과.
- 공포 변형: 같은 입력 픽셀 → 같은 출력, 알파 보존, 4톤 + 투명만 나온다.
- elf-eyes.json/elf-loops.json 스키마: 8명 × 5포즈 모두 있고 좌표가 256×384 안.
- 기존 테스트를 지우거나 skip하지 않는다. 마스코트 이름을 기대하던 테스트는 엘프 기준으로 고치고 이유를 한 줄 남긴다.

4단계. 확인
- npm run verify 통과.
- 웹 데모 ?sample=haunted-demo 에서 haunt 0 / 0.4 / 1.0 세 장을 docs/design/redesign/elves-*.png로 남긴다.
- 완료 기준을 표로 보고한다:
  - 엘프들이 책상 앞에 앉아 있고 떠 보이지 않는다(접지 그림자).
  - 배경 제거 자국(흰 테두리, 마젠타 번짐)이 없다.
  - 8명의 머리 크기가 같다.
  - 빙의된 엘프의 붉은 눈이 검은 눈 점 위에 정확히 겹친다.
  - 참이 모자 고리에 매달려 있다(Sol/Terra/Luna일 때).
  - 오염 영역 안의 엘프가 4톤으로 바뀐다.
- 커밋은 하지 않는다. 사람이 스크린샷을 보고 커밋한다.
```

## 사람이 확인할 것
- `docs/design/elves/debug-<name>.png` 8장: 눈 십자와 고리 원이 제자리인지
- `elves-*.png` 3장: 위 완료 기준
- 기존 마스코트 PNG(quill/pebble/spark, haunted 포함)는 엘프가 확정된 뒤 지워도 된다(별도 커밋)
