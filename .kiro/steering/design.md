---
inclusion: fileMatch
fileMatchPattern: "src/scene/**,src/panel/**,src/extension/**,tests/skins/**,index.html,**/*.css,e2e/**"
name: design
description: 화풍(소프트 3D 클레이 + 벅샷 룰렛식 공포, 확정)과 장면·패널 동작 규칙. 연출 파라미터, 배치, 접근성, 영어 문구.
---

# 디자인 규칙

참고 목업 (동작 예시이지 최종 화풍 아님): `docs/reference/ide-mockup/still-kiroween-ide-mockup.html`과 스크린샷 1~6.

## 화풍 — 확정: D. 소프트 3D 클레이 (2026-11-27)
참고: `docs/reference/style/cozy-styles.png`의 D, 동작 코드 `docs/reference/style/styles.html`의 `D()` 함수. **세부 에셋은 디자인 에이전트(design-dev, spec `clay-skin`)가 만든다.**

### 아늑함 (평소) — 말랑한 장난감 방
- 모든 형태는 둥글게: 모서리 반경 크게, 날카로운 꼭짓점 없음. 선(외곽선) 없음.
- 질감: 위 왼쪽에서 오는 키 라이트 → 형태마다 **방사형 그라데이션**(밝은 쪽 위 왼쪽), 바닥에 **부드러운 타원 그림자**. 하이라이트 점 하나.
- 조명: 창문 바깥 차가운 남색, 방 안은 트리와 전구의 따뜻한 주황 빛 번짐.
- 기본 팔레트 (출발점, 디자인 에이전트가 다듬음): 벽 #6a4a63→#523a52, 바닥 #c98f61→#a8724c, 창틀 #fff2da, 밤하늘 #3a4f8c, 트리 #3f9a62→#226640, 전구 빨강 #ff8a80/#d33c33·파랑 #a6c8ff/#4a7fd6·금 #fff0a8/#e0a92c, 책상 #a8683e→#7a4a2c, 모니터 화면 #8ff0c4→#45c793, 피부 #ffe1bf→#e9b48a.
- 캐릭터: 2.5등신(큰 머리, 짧은 몸), 점 눈 두 개 + 볼 터치. **모델 계열마다 포인트가 다르다**: GPT-5.6 Sol = 금빛 해 모양 장식/주황 목도리, Terra = 초록 잎 장식/올리브 목도리, Luna = 은빛 달 장식/하늘색 목도리, 그 외 모델(Claude, Qwen, GLM 등) = 별 장식, 목도리 색은 모델 계열 이름(공백 앞 첫 단어, 예: Claude·Qwen3·GLM-5)의 해시로 코랄·보라·민트·호박 4색 중 하나(같은 계열은 항상 같은 색). Free 플랜이라 GPT-5.6이 없어도 캐릭터끼리 구분돼야 한다. 모델이 없으면(앉아 쉬는 에이전트) 장식 없이 크리스마스 모자만. 에이전트 순서마다 모자 종류(산타·엘프·귀마개·비니)를 바꿔 구분.
- 포즈: seated(앉아 살짝 숨쉬기) · working(작게 통통 튀며 이동, 손 타이핑) · celebrate(두 팔 올림 + 반짝) · blocked(어깨 처짐 + 머리 위 작은 유령) · waiting(한 손 들기).
- 규칙 소품: scroll(말린 양피지 두루마리, steering) · board(벽에 꽂힌 작은 사원증·업무 카드 판, agent 프로필 — legacy-agent 유령) · clock(태엽 탁상시계, hook). 단계가 올라갈수록 소품이 살짝 바랜다(cute → suspicious → scary).
- 배지: 진한 보라 알약 모양 + 흰 글씨, 캐릭터 머리 위.

### 공포 (오염) — 벅샷 룰렛식, 확정
- 오염 셀은 **거친 디더 도트**(셀 3~4 논리 픽셀, Bayer 4×4), 뼈색 4단계 `#090808 · #282422 · #7c746a · #ece4d6` + 액센트 빨강 `#b0101a`. 원래 빨강 계열 픽셀은 액센트로.
- 밝기는 감마를 낮추고(≈0.8) 오염 중심 위쪽에서 떨어지는 **강한 스포트라이트**로 대비를 키운다. 바깥은 검정으로 가라앉는다.
- 실루엣: 키 크고 마른 검은 형체 + 빨간 점 눈 두 개. 오염된 셀 안에서만 보인다.
- 마지막 단계 글리치: 캐릭터를 빨강/청록으로 ±2.5 어긋나게, 배지 글자 일부 ▒░▓.

### 디자인 에이전트가 사람에게 보여줄 것
- `src/scene/skins/clay/gallery.html`: 캐릭터 4명 × 포즈 5종, 소품 3종 × 단계 3종, 실루엣, 배지, 전체 방(평상시 / 번지는 중 / 마지막 단계) 한 페이지.
- 사람은 G1에서 이 갤러리를 보고 고칠 점을 숫자로 적는다.

## 장면 동작 (확정)
- 논리 좌표 480×300 (`SCENE_WIDTH/HEIGHT`), 캔버스는 devicePixelRatio 배율로 선명하게.
- 레이어: 배경 → 소품(트리, 창, 전구, **규칙 소품**) → 책상 → 캐릭터 → [오염 후처리] → 실루엣 → 빙의 실 → 배지·말풍선 → 선택 표시.
- **규칙 소품:** 유령 규칙마다 벽/선반에 소품 하나 (steering = 두루마리, agent 프로필 = 업무 카드 판, hook = 고장 난 시계). 번짐의 중심.
- **오염 후처리:** 4×4 논리 픽셀 격자. 셀 중심 거리 `d = hypot(dx, dy × 1.15)`, 반경 `R = spread × 장면 대각선`. `R − d ≥ 12` 완전 오염, `0 ≤ R − d < 12` 디더 경계(Bayer 4×4), `−14 < R − d < 0` 어둡게 예고. 오염 색 = 원래 밝기를 공포 팔레트 4단계로 + 빨강 계열은 액센트 빨강.
- **보호:** spread < 1이면 모든 캐릭터 사각형은 오염 제외.
- **실루엣:** spread ≥ 0.15부터. 오염된 셀 안에서만 보인다(틈 사이로). 위치는 규칙 소품에서 첫 빙의 대상 쪽으로 `spread`에 비례해 이동. 깜빡임 주기 3초 안팎, reduced motion이면 고정 표시.
- **빙의 실:** 규칙 소품 → 빙의 대상 머리 위. 점선, 천천히 흐름. 단계가 scary면 색이 진해짐.
- **마지막 단계 글리치:** 모든 캐릭터를 빨강/청록으로 ±2.5 어긋나게 겹쳐 그림, 배지 글자 일부 ▒░▓ 치환, 5% 확률 화면 어두워짐(reduced motion이면 끔).
- **퇴마 연출:** 0.8초 동안 그 규칙의 오염 셀이 거꾸로 사라짐(바깥 → 안쪽).
- **캐릭터 상태 기계:** idle(자기 자리 앉음) → working(일어나 자리 주변 이동 + 타이핑) → celebrate(1.2초, "✓ task") → blocked(작은 유령 붙음) → waiting(손 들고 대기). 상태는 RunStatus.state로만 정한다.

## 패널 레이아웃 (확장 사이드 패널 = 웹 데모 본문)
위에서부터: 헤더(STILL KIROWEEN · N% haunted) → 장면 캔버스 → PIPELINE(루프별 에이전트, 모델, 진행 막대, n/m) → GHOSTS(규칙 → 대상, 단계 배지 글자 포함) → 웹 데모 전용: 샘플 선택, "Let it rot" 버튼, Demo 배지.

## 편집기 통합 (확장)
- 진단 소스 이름 `Still Kiroween`. possessing·zombie = Error(물결 빨강), wandering = Warning.
- 호버: Why it's a ghost / Possesses (에이전트 + 모델) / Neglected N days / Quick Fix 링크.
- 탐색기 장식: 유령 규칙 파일에 👻 배지.
- 상태 표시줄: `👻 N ghosts · M agents working · K denied`. 마지막 단계면 배경 빨강.

## 영어 문구 (그대로)
| 자리 | 문구 |
|---|---|
| 제목/부제 | Still Kiroween / Your .kiro is haunted. |
| 단계 | Cute / Suspicious / Scary |
| 호버 머리말 | Why it's a ghost / Possesses / Neglected / What it does |
| 버튼 | Exorcise / Undo / Copy fix / Let it rot |
| 유령 0개 | All clear. Merry Christmas. |
| 정상 에이전트 (마지막 단계) | Not directly affected |
| 마지막 단계 상태 | The whole office is rotting |
| 데모 표시 | Demo |

## 접근성
- 색만으로 단계 표시 금지 (글자 배지). 대비 4.5:1 이상. `prefers-reduced-motion` 존중. 패널 목록이 장면 정보를 텍스트로 모두 제공.
