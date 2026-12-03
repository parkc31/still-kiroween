# 불을 하나씩 꺼서 공포를 완성하라

지금 메인 화면이 예쁘지 않은 이유는 에셋 품질보다 **한 프레임 안에서 세 가지 렌더링 언어(매끈한 클레이 배경, 실사풍 뜨개 캐릭터, 큰 픽셀 계단 경계)가 부딪치고, 공포 영역이 스펙의 팔레트 디더가 아니라 '어둡게 누른 원본 + 격자선'으로 그려지기 때문**이다. 처방은 하나의 결정으로 모인다. 아늑한 쪽은 고해상도 클레이로 그대로 두고, 공포 쪽은 "조명이 하나씩 죽는다"는 하나의 시스템으로 다시 짠다. 썩음(haunt %)이 오르면 방의 불이 차례로 꺼지고, 어둠이 가장자리부터 조여 오고, 오염된 셀은 **4톤 마룬·올리브 디더 팔레트**로 바뀌고, 마지막에는 빙의된 책상 위 램프 웅덩이 하나만 남는다. 그 뒤로 우리만의 거대한 "규칙지기(rule-keeper)"가 비어 있던 위쪽 벽을 채우며 솟아오른다. 사용자가 준 참고 이미지를 직접 재 보면 **픽셀 절반의 밝기가 3/255 이하이고, 밝기 18%를 넘는 픽셀은 6.9%뿐**이다. 무서움은 디테일이 아니라 빛을 아끼는 데서 나온다. 이 방향은 기존 PNG 에셋과 Canvas 2D 절차적 그리기만으로 하루 안에 만들 수 있다. 새 시스템의 대부분은 이미 있는 오염 필드(`computeField`)와 공포 팔레트(`skin.horror.levels`)의 상수와 공식을 바꾸는 일이다. 바로 아래 진단과 P0 목록만 구현 에이전트에게 넘겨도 된다.

> **공개 문구 금지:** 이 보고서에 나오는 Buckshot Roulette, Return of the Obra Dinn, Doki Doki Literature Club은 내부 참고용이다. README, 웹 데모, 영상 자막, Devpost 글에 이 이름들을 쓰지 말 것(`.kiro/steering/hackathon.md` 규칙과 같음). 참고 이미지의 캐릭터 얼굴(큰 웃는 입, 이빨, 둥근 머리)이나 소품(총, 무대 조명 형태)은 따라 그리지 않는다. 가져오는 것은 조명, 팔레트, 구도 기법뿐이다.

## 일곱 가지 증상의 원인은 그림 실력이 아니라 파이프라인과 배치다

현재 화면(`current_screen_65pct.png`, 65% haunted)을 확대해 보면 코디네이터의 관찰이 모두 맞다. 가장 큰 두 증상(탁한 공포 영역, 격자선)은 스펙과 구현이 어긋난 데서 나온다. 로컬 저장소의 `.kiro/steering/design.md`는 이미 "오염 색 = 원래 밝기를 공포 팔레트 4단계로"라고 정해 두었다. 그런데 실제 화면의 공포 영역에는 트리의 초록과 오너먼트의 금색이 어둡게 남아 있다. 팔레트로 바꾸는 단계(quantize)가 빠졌거나 어둡게 누르기만 하고 있다는 뜻이다. 그래서 "의도한 2톤 디더"가 아니라 "더러운 필터"로 읽힌다. 평가 기준표(`docs/design/RUBRIC.md` 기준 3)가 3점짜리로 꼽은 "그냥 어두운 필터"가 바로 이 상태다.

| 증상 (스크린샷) | 원인 |
|---|---|
| 공포 영역 전체에 가는 격자선 | 논리 좌표 480×300 캔버스가 화면에 640 CSS px로 그려져 배율이 **1.333배**다. 4 논리 px 셀이 5.33 px에 걸리고, `fillRect` 경계가 안티앨리어싱되면서 틈이 줄무늬로 보인다. 정수 배율이 아니면 픽셀이 고르지 않게 그려진다는 MDN 경고와 같은 현상이다 ([MDN](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look)) |
| 공포가 탁하고 지저분함 | 팔레트 단계화 없이 원본 색을 어둡게만 눌렀다. 디더 무늬가 아니라 채도 낮은 원본 색이 남는다 |
| 경계가 큰 사각 블록 계단 | 오염 필드가 순수한 원 거리(`hypot(dx, dy×1.15)`)로 계산된다. 대각선이 4 px 셀 단위 계단으로 깎이고 경계를 흔드는 노이즈가 없다 |
| 위쪽 60%가 빈 벽, 소품이 작음, 캐릭터가 바닥선에 일렬 | 배경 PNG의 수평선이 높이의 약 66%에 있다. 캐릭터(약 52 논리 px)와 책상을 그대로 맨 아래에 놓아서다. 접지 그림자가 없어 떠 보인다 |
| 빨간 점선이 화면을 가로지름 | 스펙의 "빙의 실(점선)"이 소품마다 대상까지 항상 그려진다. 소품이 대상과 멀리 떨어져 있어 선이 길다 |
| 빙의 캐릭터가 밋밋한 회색 털실 | 회색 스프라이트를 그대로 보여 준다. 조명이 바뀌지 않으니 "아픈" 정도로만 읽히고 무섭지 않다 |
| UI가 무난함, "Idle / No task assigned / 0/0" | 크림색 카드가 공포 상태에서도 그대로다. 데모용 기본 데이터가 비어 있다 |

여기에 화면 밖 문제가 하나 더 있다. 1280 px 폭 웹 데모에서 캔버스가 가운데 640 px만 차지하고 나머지는 보라색 여백이다. 영상에서 장면이 작게 보이는 것은 그림이 아니라 레이아웃 탓이다.

## 참고 이미지는 "빛의 절약"과 "정면에서 다가오는 하나"로 무섭다

사용자가 준 참고 화면을 픽셀 단위로 재 보면 공포의 정체가 숫자로 나온다. **중앙값 밝기 3/255, 90번째 백분위 39/255**. 가장 많은 색은 순수 검정이 아니라 `#150f0f`, `#231c1b`, `#2f2420`, `#4d3e34` 같은 따뜻한 갈색 검정이다. 가장 밝은 무리조차 `#85685e`(먼지 낀 살색), 테이블은 `#352e20` 계열의 병든 올리브다. 흰색은 한 픽셀도 없다. 공개 기사들도 이 게임의 "grungy art style"이 개발자의 시그니처이며, 버려진 공장을 탐험한 경험에서 나왔다고 쓴다 ([80.lv](https://80.lv/articles/buckshot-roulette-developer-on-making-the-game-solo-feedback-success/)). 2026년의 한 2차 분석 기사는 64×64 텍스처, nearest-neighbor 필터, 심한 비네팅, 가장자리에서 깜빡이는 노이즈, 매 프레임 입히는 먼지와 그레인을 기법으로 꼽는다 ([foro3d](https://foro3d.com/en/2026/mayo/como-buckshot-roulette-recrea-el-terror-industrial-de-los-90-en-godot.html)). 공식 출처가 아니므로 세부 수치보다 방향만 참고한다.

가져올 기법은 다섯 가지다. 첫째, **거의 검정으로 눌린 환경**과 소수의 동기 있는 광원(무대 조명) 아래 생기는 빛 웅덩이. 둘째, 순흑백이 아닌 **채도 낮은 제한 팔레트**(마룬, 녹, 올리브, 뼈색). 셋째, 저해상도 텍셀과 그레인. 넷째, **프레임 가운데에서 크게 다가오는 형체 하나**와 전경의 테이블 모서리로 만드는 1인칭 구도. 다섯째, 거의 움직이지 않는 정적. 이 마지막 원리는 기존 메모와도 맞는다. 다른 1비트 작품들도 대부분의 물체를 단색 덩어리로 두고 디더는 음영에만 썼고 ([Game Developer](https://www.gamedeveloper.com/design/lucas-pope-and-the-rise-of-the-1-bit-dither-punk-aesthetic)), 아래에서 위로 비추는 빛은 공포 연출용으로 아껴 둔다는 셰이딩 원칙도 있다 ([Pixnote](https://pixnote.net/en/learn/shading)).

### 순수 1비트 대신 4톤 마룬·올리브 디더를 쓴다

기존 컨셉은 "1-bit dithered horror"였고, 스펙은 이미 회색 뼈색 4단계(`#090808 · #282422 · #7c746a · #ece4d6`)에 빨강 액센트 `#b0101a`를 쓴다. 권장안은 **단계 수(4)와 알고리즘(Bayer 4×4)은 유지하고 색만 바꾸는 것**이다. 순수 1비트는 대비가 가장 세고 정체성이 뚜렷하다. 하지만 넓은 어두운 영역이 50% 체커 무늬로 덮이면 소음처럼 보이고, 선명한 점은 영상 압축에서 번지며 없던 회색이 생긴다 ([Game Developer](https://www.gamedeveloper.com/design/lucas-pope-and-the-rise-of-the-1-bit-dither-punk-aesthetic)). 4톤 램프에서는 어두운 영역이 서로 비슷한 잉크와 마룬 사이에서 디더되어 그레인 같은 질감이 된다. 밝은 뼈색 무늬는 램프 웅덩이 안에서만 나온다. 참고 이미지의 "93%가 어둠" 분포를 그대로 재현하는 셈이다.

| 역할 | hex | 메모 |
|---|---|---|
| T0 잉크 | `#0a0706` | 따뜻한 검정. 순흑 금지 |
| T1 핏빛 마룬 | `#2b1312` | 어둠 속 대부분의 무늬 |
| T2 병든 올리브 | `#4b4429` | 마룬과 섞이면 참고 이미지의 갈색 올리브(`#352e20`)처럼 보인다 |
| T3 뼈색 | `#cbb89a` | 램프 웅덩이 안에서만. 패널 폭 470 px에서 읽히도록 참고(`#85685e`)보다 밝게 |
| 번 엣지(경계 띠) | `#8a3a1c` 녹 | R/(R+G+B)=0.62. 포화 빨강이 아니어서 움직여도 안전 |
| 눈·빙의 모니터 | `#b0101a` | R 비율 0.81이라 XAG 기준 **포화 빨강**이다. 작은 면적에 정지 상태로만 쓰고 넓게 깜빡이지 않는다 ([XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118)) |
| 램프 전구 | `#d9a441` | 전구 자체 1~2개에만 |

이렇게 바꾸면 `docs/design/RUBRIC.md` 기준 3에 적힌 옛 팔레트도 함께 고쳐야 한다. 그대로 두면 평가자 에이전트가 새 팔레트를 "팔레트 밖 색"으로 감점한다. 공개 문구의 "1-bit"도 4톤에서는 정확하지 않으니 "dithered horror" 또는 "lo-fi dithered horror"로 바꾸기를 권한다.

## 아트 디렉션 결정: 아늑함은 매끈하게, 공포는 조명이 죽는 하나의 시스템으로

결정은 이렇다. **아늑한 영역은 DPR 배율의 매끈한 클레이로 그린다. 픽셀 격자는 오염된 셀 안에서만 존재한다. 공포의 진행은 "빛이 꺼지는 순서"로 표현한다.** 클레이 질감은 부드러운 그라데이션과 블러 그림자에 기대기 때문에 저해상도 격자와 같이 쓸 수 없다. 그래서 "아늑함 = 부드러운 고해상도, 공포 = 거친 저해상도" 대비 자체를 이야기 장치로 쓰는 편이 낫다는 것이 기존 리서치의 결론이다. 이 결론은 사용자가 처음 원한 "따뜻한 3D 크리스마스에서 도트 호러로 바뀌는 연출"과도 맞는다. 조명을 축으로 삼는 이유는 세 가지다. 참고 이미지의 핵심이 빛의 절약이다. 어둡게 하고 빛이 닿는 곳만 지우는 방식은 아늑한 방 일러스트의 정석 기법을 뒤집은 것이다 ([Clip Studio Tips](https://tips.clip-studio.com/en-us/articles/7070)). 그리고 작년 Costume 부문 3위작은 라이트 모드를 "불이 꺼지는" 다크 모드로 바꾸고 진행도에 따라 손전등 반경을 키워, 효과 자체를 기능에 묶었다 ([Devpost: SpookBnB](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark)). 올해 Costume 부문 문구도 "앱의 기능을 강화하는 으스스한 디자인 요소"를 요구한다 ([Kiroween 2026](https://kiroween.devpost.com/)).

단계는 haunt %에 결정적으로(시드 고정) 묶는다. 스펙의 Cute / Suspicious / Scary 단계 위에 조명 상태를 얹는다.

| haunt | 단계 | 조명 | 오염과 인물 |
|---|---|---|---|
| 0–15% | Cute | 모든 불 켜짐. 창밖 눈, 트리 전구 반짝임 | 없음 |
| 15–40% | Suspicious | 창의 눈이 멈추고 밤하늘이 `#1a1420`으로 식는다. 비네트 시작(안쪽 반경 0.8→0.6) | 소품 주변에 노이즈 경계와 녹빛(`#8a3a1c`) 번 엣지. 틈 사이 실루엣(기존 스펙) |
| 40–75% | Scary | 트리 전구가 하나씩 꺼진다(전구 i는 `h > 0.40 + 0.35·rank_i`에서 꺼짐, 꺼지기 직전 1회 120 ms 깜빡). 주변광 1.0→0.35 | 오염 셀 4톤 팔레트. **빙의된 책상 위에 램프 웅덩이**가 켜진다. 그 모니터는 `#b0101a`, 캐릭터 눈 2점도 액센트, 아래에서 위로 붉은 빛 |
| 75–100% | Final | 주변광 0.12. 램프 웅덩이만 남는다 | 규칙지기가 책상 뒤에서 솟아 위쪽 벽을 채운다. 전경 테이블 모서리, 느린 카메라 푸시, 공포 영역에만 그레인 |

퇴마(Exorcise)는 같은 시스템을 거꾸로 돌린다. 전구가 역순으로 다시 켜지고, 따뜻한 금빛 띠의 고리가 클릭 지점에서 600~900 ms 동안 퍼지며 색을 되돌린다. 마스크를 거꾸로 돌리는 디졸브 기법이라 코드를 다시 쓸 수 있다 ([Godot Shaders](https://godotshaders.com/shader/2d-dissolve-with-burn-edge/)). 영상에서 "불이 돌아온다"는 장면이 만족감을 주는 지점이다.

## P0·P1·P2 실행 목록: 오늘 할 일은 6개, 잘라낼 선은 4번 뒤

식별자는 로컬 저장소의 spec 문서(`haunted-room`, `clay-skin`, `.kiro/steering/design.md`) 기준이다. 로컬 사본에는 `src/scene/`이 없으므로 실제 프로덕션 코드의 이름은 다를 수 있다. 시간은 Kiro 에이전트 한 명 기준 추정치다. **P0의 1~4가 최소선**이다. 시간이 모자라면 5, 6보다 1~4를 끝내는 것이 화면 인상을 더 크게 바꾼다.

### P0 — 오늘 반드시 (합계 약 7~9시간, 병렬 가능)

| # | 무엇을 | 근거 레퍼런스 | 구체 파라미터 | 시간 | 효과 |
|---|---|---|---|---|---|
| 1 | **공포 셀을 진짜 팔레트 디더로 + 격자선 제거.** 공포 레이어를 240×150(2 논리 px 텍셀) `ImageData`에 그리고 `Uint32Array`로 한 번에 쓴 뒤, `imageSmoothingEnabled=false`로 키워 붙인다. 셀마다 `fillRect`를 쓰지 않는다. 웹 데모 캔버스는 CSS 폭을 **960 px(정확히 2배)**로 고정한다 | 다중 단계 ordered dither ([surma.dev](https://surma.dev/things/ditherpunk/)), 타입 배열로 픽셀 쓰기 ([Mozilla Hacks](https://hacks.mozilla.org/2011/12/faster-canvas-pixel-manipulation-with-typed-arrays/)), 정수 배율 ([MDN](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look)) | `skin.horror.levels = ['#0a0706','#2b1312','#4b4429','#cbb89a']`. 아래 코드 참고. 대비 전처리 `(L-0.5)*1.5+0.5`, 감마 근사 `L*L`. Bayer 인덱스는 화면 좌표 `(x&3, y&3)`에 고정하고 프레임마다 움직이지 않는다 | 1.5h | 매우 큼. "더러운 필터"가 "의도한 디더"로 바뀐다 |
| 2 | **경계를 계단에서 유기적인 번 엣지로.** 오염 필드에 시작 시 한 번 구운 노이즈와 아래로 흐르는 편향을 더한다 | 디졸브와 번 엣지 ([Godot Shaders](https://godotshaders.com/shader/2d-dissolve-with-burn-edge/)) | `e = R − hypot(dx, dy·1.15) + A·noise[i] + k·max(0, y − propY)`, `A=18` 논리 px, 노이즈 주파수 ≈0.06, `k=0.35`. `0<e<3`이면 녹 `#8a3a1c` 띠. 노이즈는 `Float32Array(120*75)`에 1회 생성. 경계 띠는 프레임마다 ±1 px 가로로 찢기기만 하고 밝기는 깜빡이지 않는다 | 1h | 큼. 세 번째 렌더링 언어(큰 블록 계단)가 사라진다 |
| 3 | **조명 모델 한 개로: 주변광 감소 + 램프 웅덩이 + 조여 오는 비네트.** 오염 셀은 양자화 전에 `L *= light(x,y,h)`를 곱한다. 아늑한 셀은 같은 값으로 `multiply`만 한다. 트리 전구는 배경 PNG에 박혀 있으므로 전구 위치 6~10곳을 손으로 찍어, 켜짐이면 `lighter` 글로우(반경 ≤12 논리 px, 스펙 한도), 꺼짐이면 어두운 점을 덮는다 | 어둡게 깔고 빛 닿는 곳만 지우기 ([Clip Studio](https://tips.clip-studio.com/en-us/articles/7070)), 진행도에 묶인 빛 반경 ([SpookBnB](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark)) | `ambient = lerp(1, 0.12, smoothstep(0.15, 0.9, h))`. 비네트 `rIn = lerp(0.8, 0.25, h)`, `rOut = rIn + 0.45`(반대각선 비율). 램프 `pool = 1 − smoothstep(0.45, 1, hypot((x−lx)/70, (y−ly)/55))`, 중심은 빙의 책상 위 10 px. `light = max(ambient·vig, 0.95·pool)`. 위에서 책상까지 사다리꼴 빛줄기(알파 0.25, 디더로 자연히 띠가 생김) | 2h | 매우 큼. 참고 이미지 분위기의 핵심 |
| 4 | **점선 제거, 빙의는 위치·램프·눈으로 표시.** `computeLayout`이 규칙 소품을 **빙의 대상 책상 바로 위 벽**(x = 책상 x, y 70~100)에 건다. 대상이 없는 소품은 트리 옆 "차가운 구석"에 모은다. 빙의 대상: 모니터 `#b0101a`, 눈 2점 액센트, 모니터에서 위로 비추는 붉은 빛(`screen`, 알파 0.35, 캐릭터 아래쪽 절반). 점선은 패널 GHOSTS 행에 호버하거나 선택할 때만 1개, 1 px, 알파 0.5, 정지 | 상태를 장소로 표현 ([Star Office UI](https://raw.githubusercontent.com/ringhyacinth/Star-Office-UI/master/README.en.md)), 데이터를 소품으로 ([Claude Office](https://cdn.jsdelivr.net/gh/paulrobello/claude-office@main/README.md)), 아래에서 오는 빛 = 공포 ([Pixnote](https://pixnote.net/en/learn/shading)) | 소품 → 램프 → 캐릭터가 한 세로줄에 서서, 선 없이 "이 규칙이 이 에이전트를 홀렸다"가 읽힌다. 2번의 아래로 흐르는 편향 덕에 오염이 소품에서 대상 쪽으로 번진다 | 1.5h | 큼. 시각 소음 제거와 정보 전달을 함께 해결 |
| 5 | **규칙지기 (마지막 단계의 거대 형체, 우리 디자인).** 기존 `drawSilhouette`에 scale 인자를 더해 크게 그린다. 책상 뒤, 위쪽 빈 벽을 채운다. 오염 패스 **전에** 그려서 1번 양자화와 3번 조명을 그대로 받게 한다(아래쪽 가장자리가 램프에 붉게 비침) | 정면 중앙의 큰 형체 하나(참고 이미지 관찰), 정적 속 위협 | 폭 220 논리 px(46%), y 10→215, 빙의 책상 뒤 중앙. 형태: 늘어진 천 몸통, 고개 숙인 낡은 산타 모자 그림자 아래 **얼굴 없는 공허**, 세로 눈 슬롯 2개(각 4×10 px, `#b0101a`). 웃는 입, 이빨, 둥근 머리, 손에 든 물건은 금지. 등장: y 오프셋 120→0, 1.4초 easeOutCubic(h가 0.85를 넘을 때). 대기: scaleY 1±0.012 @0.2 Hz, 눈은 6~11초 무작위 간격으로 120 ms 감김. 퇴마하면 역재생 | 2–2.5h | 매우 큼. 빈 벽 구도 문제와 "유령이 안 보임" 문제를 함께 해결. 영상의 핵심 장면 |
| 6 | **구도: 캐릭터와 책상 1.4배, 책상이 몸을 가림, 접지 그림자.** 캐릭터는 약 75 논리 px. 책상 상판 폭은 캐릭터 폭의 1.5배(~100 px)이고, 책상을 캐릭터 **뒤가 아니라 앞**에 그려 몸 아래 30%를 가린다(모니터는 책상 오른쪽 끝). 가운데 에이전트는 기준선 y=250, 0.92배로 조금 뒤에, 양옆은 y=272. Y 정렬 | 의자 등받이가 앉은 사람을 가리는 Y 정렬 ([Pixel Agents](https://raw.githubusercontent.com/pablodelucca/pixel-agents/main/CLAUDE.md)), 2겹 접지 그림자(클레이 리서치) | 그림자: 바깥 타원 폭 1.1×발판, 높이 0.25×, `rgba(60,30,40,0.35)`, `blur(4px)` + 안쪽 0.7배, 알파 0.4, `blur(1.5px)`. 한 번 미리 그려 캐시(블러는 기기 px 단위이므로 DPR을 곱한다). 소품은 1.8배(~45 px) | 1.5h | 큼. "작고 떠 있는 장난감 줄"이 "책상에 앉아 일하는 팀"으로 바뀐다 |

P0 1번의 양자화 핵심 (`render.ts`의 오염 칠하기 자리):

```ts
const LEVELS = [0x0a0706, 0x2b1312, 0x4b4429, 0xcbb89a];        // skin.horror.levels
const B4 = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
let L = (0.2126*r + 0.7152*g + 0.0722*b) / 255;
L = clamp01((L*L - 0.5) * 1.5 + 0.5);          // 감마 근사 + 대비: 큰 면은 단색, 중간톤만 무늬
L *= light(x, y, h);                            // P0-3
const v = L * (LEVELS.length - 1), base = Math.floor(v);
const t = (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;   // 화면 고정, 프레임마다 이동 금지
const idx = Math.min(LEVELS.length - 1, base + (v - base > t ? 1 : 0));
```

### P1 — 시간이 남으면 (합계 약 3~4시간)

| 무엇을 | 근거 | 파라미터 | 시간 | 효과 |
|---|---|---|---|---|
| **패널 크롬이 haunt에 따라 어두워짐.** h ≥ 0.4부터 CSS 변수 보간: 카드 `#fbf1e1→#15100e`, 글자 `#cbb89a`, 테두리 1 px `#2b1312`, 블러 없는 그림자 `2px 2px 0 #0a0706`. 1.2초 전환. 제목만 픽셀 또는 좁은 글꼴, 본문은 `var(--vscode-font-family)` | 블러 없는 UI 그림자 ([Pixel Agents](https://raw.githubusercontent.com/pablodelucca/pixel-agents/main/CLAUDE.md)), 불 꺼지는 모드 전환 ([SpookBnB](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark)) | 크림 카드는 Cute 단계에만 | 1h | 중간~큼. 화면 전체가 같은 이야기를 한다 |
| **데모 기본 데이터 채우기.** "Idle / No task assigned / 0/0" 대신 예: `api-dev · Add /orders endpoint · 3/5 · Working` | 데이터를 미리 채우고 느린 호출은 흉내 내라 ([JetBrains](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/)) | `demo-state.ts` 4종 모두 | 0.5h | 중간. 영상의 완성도 인상 |
| **전경 테이블 모서리 + 카메라 푸시.** Final 단계에서 화면 아래 y 282~300에 살짝 휜 잉크 띠와 램프 쪽 1 px 뼈색 테두리. 규칙지기 눈 쪽으로 scale 1→1.06, 2초 easeInOut | 1인칭 구도(참고 이미지 관찰) | `prefers-reduced-motion`이면 푸시 없음 | 0.75h | 중간. 형체가 "다가오는" 느낌 |
| **공포 영역에만 그레인.** 128×128 노이즈를 4장 미리 구워 두고 오염 마스크로 잘라 `overlay` 알파 0.08로 입힌다. 8 fps로 4장 순환 | 매 프레임 입히는 그레인과 먼지 ([foro3d](https://foro3d.com/en/2026/mayo/como-buckshot-roulette-recrea-el-terror-industrial-de-los-90-en-godot.html)) | 휘도 변화 ±5% 이내(XAG의 플래시 정의는 10% 이상 변화). reduced-motion이면 정지 | 0.75h | 중간 |
| **위쪽 벽 가랜드.** 벽 위쪽을 가로지르는 절차적 전구 줄 12~16개. 규칙 건강도가 떨어지면 하나씩 꺼지는 계기판 | 데이터를 소품으로 표현하는 계기 ([Claude Office](https://cdn.jsdelivr.net/gh/paulrobello/claude-office@main/README.md)) | 3번의 전구 끄기 규칙을 그대로 쓴다 | 0.75h | 중간. Cute 단계의 빈 벽을 채운다 |

### P2 — 이번에는 건너뛴다

| 하지 않을 것 | 이유 |
|---|---|
| 마지막 단계 빨강/청록 ±2.5 어긋남(`design.md` 글리치) | 색수차는 "gaudy mess"가 되기 쉽다는 경고가 있다 ([dvdfu](https://medium.com/@dvdfu/practical-juicing-for-game-devs-efe9b06c246b)). 정적인 규칙지기와 충돌한다. 대신 경계 띠만 ±1 px 찢는다 |
| "5% 확률 화면 어두워짐" | 매 프레임 판정이면 60 fps에서 평균 **초당 3회 전체 화면 깜빡임**이다. XAG 118의 3회/초, 20% 면적 한도에 걸린다 ([XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118)). 판정 방식을 확인하고 끄거나, 3~8초 무작위 간격의 1회 사건으로 바꾼다 |
| 회색 털실 스프라이트를 그대로 노출 | 마지막 단계에서는 그 스프라이트를 1번 양자화에 입력으로만 넣는다. 그러면 마룬·올리브 디더에 아래서 붉게 비친 형체가 된다. 그 전 단계는 스펙대로 보호한다 |
| Three.js, 블루 노이즈 런타임 생성, 틸트시프트 DOF | 새 의존성이 생기거나(사람이 설치해야 함), JS로 64×64 블루 노이즈를 만드는 데 약 1분이 걸리거나 ([surma.dev](https://surma.dev/things/ditherpunk/)), 효과 대비 시간이 크다 |
| 배경 PNG 재생성 | 시간 위험이 크다. 필요하면 `drawImage` 원본 사각형을 아래쪽 중앙으로 1.15배 잘라 벽 비율만 줄인다(15분) |

## 레퍼런스 한눈에

| 작품·자료 | 가져올 것 | 링크 |
|---|---|---|
| 사용자 참고 이미지 (Buckshot Roulette, **공개 문구 금지**) | 93% 어둠, 램프 웅덩이, 갈색 검정·올리브·뼈색 팔레트, 정면 중앙의 큰 형체, 전경 테이블, 정적 | [80.lv 인터뷰](https://80.lv/articles/buckshot-roulette-developer-on-making-the-game-solo-feedback-success/), [foro3d 분석(2차 자료)](https://foro3d.com/en/2026/mayo/como-buckshot-roulette-recrea-el-terror-industrial-de-los-90-en-godot.html) |
| Return of the Obra Dinn 등 1비트 작품 (**공개 문구 금지**) | 물체는 단색 덩어리, 디더는 음영에만, 영상 압축 주의 | [Game Developer](https://www.gamedeveloper.com/design/lucas-pope-and-the-rise-of-the-1-bit-dither-punk-aesthetic) |
| Ditherpunk (Surma) | 다중 단계 ordered dither, 감마, Bayer와 블루 노이즈 선택 | [surma.dev](https://surma.dev/things/ditherpunk/) |
| 2D dissolve with burn edge | 노이즈 임계 마스크, 번 엣지 띠, 역재생 퇴마 | [Godot Shaders](https://godotshaders.com/shader/2d-dissolve-with-burn-edge/) |
| SpookBnB (Kiroween 2025 3위) | 불이 꺼지는 모드 전환, 진행도에 묶인 빛 반경 | [Devpost](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark) |
| Pixel Agents | Y 정렬로 가리기, 블러 없는 UI 그림자, 정수 배율 | [CLAUDE.md](https://raw.githubusercontent.com/pablodelucca/pixel-agents/main/CLAUDE.md) |
| Star Office UI / Claude Office | 상태를 장소로, 데이터를 소품으로 | [Star Office](https://raw.githubusercontent.com/ringhyacinth/Star-Office-UI/master/README.en.md), [Claude Office](https://cdn.jsdelivr.net/gh/paulrobello/claude-office@main/README.md) |
| Clip Studio 아늑한 방 팁 | 어둡게 깔고 빛 닿는 곳만 지우기, 흐린 접지 그림자 | [Clip Studio](https://tips.clip-studio.com/en-us/articles/7070) |
| Pixnote 셰이딩 | 광원 방향 하나, 아래에서 오는 빛은 공포용 | [Pixnote](https://pixnote.net/en/learn/shading) |
| The Digital Exorcist (Kiroween 2025) | 효과가 너무 많으면 명확성이 떨어진다는 교훈 | [Devpost](https://devpost.com/software/the-digital-exorcist) |

## 깜빡임 한도와 데모 영상 구도

지킬 한도는 네 가지다. 첫째, 플래시는 **초당 3회 이하이고 화면의 20~25% 미만**이어야 한다 ([XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118), [MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Seizure_disorders)). 전구가 꺼지기 직전의 깜빡임, 규칙지기의 눈 감기, 퇴마 반짝임은 모두 작은 면적의 1회 사건으로 둔다. 둘째, `#b0101a`는 포화 빨강이라 넓게 켜고 끄지 않는다. 움직이는 경계에는 녹 `#8a3a1c`를 쓴다. 셋째, 움직이거나 바뀌는 패턴은 밝고 어두운 줄무늬가 5쌍을 넘지 않아야 한다 ([MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Seizure_disorders)). 그래서 디더 행렬은 화면에 고정하고 마스크만 움직인다. 넷째, `prefers-reduced-motion`이면 그레인, 카메라 푸시, 전구 깜빡임을 끄고 각 단계의 정지 프레임만 보여 준다.

영상은 3분 미만이어야 하고, 만든 기기에서 실제로 동작하는 모습을 보여야 한다 ([Kiroween 2026](https://kiroween.devpost.com/)). 심사위원 조언대로 90초 안에 동작을 보여 주고, 기능 나열보다 전후 대비 한 번을 택한다 ([JetBrains](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/)). 0:00~0:03은 눈 내리는 아늑한 방이다. "Let it rot"을 누르면 창이 식고 전구가 하나씩 꺼지고 램프 하나만 남는다. 0:08~0:12에 규칙지기가 솟는 장면이 들어가고, 이 장면을 Devpost 썸네일로도 쓴다. 이후 Kiro IDE 안에서 진단 호버, Quick Fix, 퇴마(불이 역순으로 켜짐)를 하나의 흐름으로 보여 준다. 녹화는 웹 데모 캔버스 960 px(2배) 이상으로 하고, 편집기에서 확대할 때는 nearest-neighbor를 쓴다. 1440p 이상으로 올려 비트레이트를 확보한다. 4톤 팔레트는 어두운 영역의 무늬 대비가 낮아서 순수 1비트보다 유튜브 압축에서 덜 뭉개진다.

## Conclusion

이번 진단에서 바뀐 관점은 "더 예쁜 에셋"이 아니라 **"빛을 어떻게 아끼느냐"가 화면의 질을 정한다**는 점이다. 참고 이미지는 디테일 덕에 무서운 게 아니다. 프레임의 93%를 버리고 남은 빛 몇 개를 의미 있는 곳에 놓기 때문에 무섭다. Still Kiroween에서는 그 "의미 있는 곳"이 곧 데이터다. 램프는 빙의된 에이전트를, 꺼진 전구 수는 규칙이 방치된 정도를, 솟아오르는 규칙지기는 마지막 단계를 뜻한다. 그래서 같은 변경이 Costume 부문의 "기능을 강화하는 공포 디자인"과 Best Demo의 "기억에 남는 한 장면"을 함께 노린다.

불확실한 점도 남는다. 프로덕션 코드가 로컬 spec 문서와 다를 수 있다. 특히 격자선의 원인(비정수 배율 대 셀 사이 틈)은 실제 렌더 코드에서 한 번 확인해야 한다. 4톤 팔레트의 hex 값은 470 px 사이드 패널과 960 px 웹 데모에서 각각 눈으로 보고 T3 뼈색 밝기를 ±10% 조정할 여지가 있다. 시간이 모자라면 P0 1~4만으로도 "세 가지 화풍이 싸우는 화면"은 "불이 꺼져 가는 하나의 방"이 된다. 규칙지기는 그다음 순서의 가장 큰 보상이다.
