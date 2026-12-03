# Kiro 활용 기록 — main 브랜치

## 2024-11-27
- **기능**: spec-driven development (ghost-scanner task 1)
- **내용**: paths, dates, snapshot 정규화 모듈과 테스트 픽스처 작성 (44개 테스트)
- **결과**: 스냅샷 정규화 로직 완성, buildSnapshot 도우미로 확장·스크립트·테스트가 같은 형식 공유
- 2026-12-02 | spec-driven development: haunted-panel task 8 connected the production scanner and clay scene to the panel, generated the demo snapshot, and added 1 integration test covering all 5 ghost types.
- 2026-12-02 | spec-driven development: haunted-panel task 9 regenerated the dogfooding snapshot and added a 196-event recorded pipeline replay for the web demo.
- 2026-12-02 | spec-driven development: haunted-panel task 10 added 1 Playwright scenario covering demo load, rot progression, exorcism, and 4 captured screenshots.
- 2026-12-02 | spec-driven development: kiro-extension task 9 wired the extension engine to the production scanner, updated the boundary expectation, and added 1 haunted-demo integration test asserting 5 diagnostics.
- 2026-12-02 | verification loop: clay-skin preflight reran the scene performance check 3 times and the 284-test full suite once, confirming the 4 ms gate passes without cross-spec changes.
- 2026-12-02 | spec-driven development: ghost-scanner task 10 added 1 performance test proving a 5,000-file snapshot scans within the 200 ms limit.
- 2026-12-02 | spec-driven development: clay-skin task 9.3 resolved 5 final design findings with distinct pose silhouettes, rounded protection masks, separated room layers, a broken hook prop, and stronger wall AO; 286 tests pass.
- 2026-12-02 | spec-driven development: clay-skin task 9.4 separated the desk from Luna, sharpened working silhouettes, rounded 4 protection masks, strengthened the horror spotlight, and added wall shadows to 3 props; 287 tests pass.
- 2026-12-02 | 디자인 평가 피드백 반영(바이브 코딩, 사람 지시) | design-eval-5 craft 3점 지적 4개를 코드 스킨에서 수정하고 방 3상태를 2배 확대 캡처로 확인 | verify 291개 통과, 변경 파일 6개
  - surprise: 시간 측정 테스트 3개가 기계 부하(load average 12)에서만 실패했다. 코드 문제가 아니라 부하가 내려간 뒤 재실행해 통과
- 2026-12-02 | 이미지 생성·에셋 검증(바이브 코딩, Higgsfield + 사용자 제공 OpenAI image_gen 결과) | 비인간형 클레이 마스코트 3종×5포즈와 방·소품·유령 25개를 크기·RGBA·투명도 검사 후 raw 에셋으로 채택 | 25/25 파일 검증, verify 291개 통과
  - surprise: Higgsfield로 seated 후보 3개를 먼저 생성했지만, 사용자가 제공한 all-assets 세트가 15개 포즈 전체에서 재질과 캐릭터 일관성이 더 높아 해당 세트로 교체
- 2026-12-02 | 이미지 스킨 연결(바이브 코딩, 사람 지시) | Skin 인터페이스 뒤에 clay-image 스킨을 끼우고 코드 스킨을 폴백으로 유지, 방 3상태를 실제 브라우저로 캡처해 보호 영역·소품 겹침을 찾아 수정 | 테스트 291→304개, 에셋 25개 번들(총 1.6MB)
  - surprise: 이미지 배경에서는 보호 영역의 직사각형 경계가 훨씬 눈에 띄었다. field 계약은 그대로 두고 렌더 단계에서만 모서리를 둥글게 해결
- 2026-12-02 | 공포 캐릭터 레이어(바이브 코딩, 사람 방향 전환) | 보호 구멍을 제거하고 15개 정상 포즈와 알파가 같은 공포 포즈를 만들어 4×4 오염 셀로 clip, 배경·책상·소품·유령 포함 에셋 40개 모두 번들 | 테스트 310개 통과, 공포 레이어 15/15 알파 바이트 일치, 런타임 에셋 2.0MB
  - surprise: 생성형 모델로 공포 포즈를 다시 그리면 픽셀 정렬이 깨지므로 Pillow의 결정적 Bayer 변환이 레이어 합성에 더 적합했다
- 2026-12-02 | 배치·애니메이션·상호작용(웹 검색 + 인터뷰로 방향 확정, 바이브 코딩) | vscode-pets·idle-web-animation·game-feel 스킬을 조사해 실제 에셋 목업 3안을 만든 뒤 사용자 선택(A, 두 줄, 추천 전부)으로 구현 | 테스트 312→333개, 겹침 0(줄마다 등간격·앞뒷줄 상자 비겹침 테스트), 30fps 상한
  - surprise: 퇴마된 유령이 패널 상태에서 즉시 빠져 장면이 소품 위치를 잃었다. 직전 상태의 레이아웃으로 반짝이 원점을 기억해 해결
- 2026-12-03 | 호러 화면 P0-1(바이브 코딩, 사람 지시) | 240×150 4톤 디더를 12fps 캐시·2렌더 deferred readback으로 구현하고 URL haunt 촬영 모드와 2배 CSS 캔버스를 검증 | 디더 평균 0.53ms, 전체 프레임 최대 9.20ms, 스크린샷 4장, 테스트 352개 통과
  - surprise: Kiro CLI가 Playwright 이미지 결과 뒤 `write ERANGE`로 응답을 누락했지만 도구 부작용은 유지되어 작은 배치 호출로 검증을 완료
- 2026-12-03 | Kiro CLI 세션 사용량 스냅샷 | 완료된 `usage_summary` 19개에서 824.09 credits(성공 293.24·실패 530.84), 모델 요청 760회, 도구 사용 754회, 실행 17.10시간 확인 | 원시 input/output token 필드는 없어 추정하지 않음
