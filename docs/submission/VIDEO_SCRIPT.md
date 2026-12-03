# 영상 대본 — 자막만, 음성 없음 (2:50 목표, 3:00 미만 필수)

규칙: 실제 기기(Kiro IDE)에서 동작하는 모습이 중심. 허락 없는 음악·상표 금지. 공포 연출 참고 게임 이름 금지.
형식: **내레이션 없음, 영어 자막(화면 텍스트)으로 설명.** 음악은 퍼블릭 도메인 캐롤 "Silent Night"(1818) 멜로디를 코드로 직접 합성한 것만 쓴다(외부 음원·샘플 없음). 글리치 전환마다 잡음과 함께 노래가 끊기고 비틀린다.
녹화: 기능이 모두 완성된 뒤. 데모 저장소(`npm run demo-repo` → Kiro IDE로 열기), 웹 데모(`?haunt=` 파라미터), `docs/PIPELINE_REPORT.md`.

## 자막 규칙
- 한 장면에 1~2줄, 한 줄 42자 안팎. 한 자막은 최소 2.5초, 읽는 속도는 초당 약 15자.
- 위치: 화면 하단 중앙, 흰 글자 + 반투명 검은 띠. 핵심 숫자·단어만 굵게.
- 장면 전환 카드(검은 화면 + 큰 글씨)는 3번만: 오프닝, 반전(2:05), 엔딩.
- 코드·터미널 화면은 자막이 가리지 않게 2~3배 확대 컷 + 자막은 위쪽으로.

| 시간 | 화면 | 자막 (영어) |
|---|---|---|
| 0:00–0:05 | 카드 → 아늑한 클레이 사무실, 캐릭터들이 일하는 중 | **It's Christmas.** / Halloween is long over. |
| 0:05–0:10 | 글리치 → 마지막 단계(`?haunt=1`)로 방 전체가 잠식된 화면 | But **Kiroween isn't over.** / It's hiding in your `.kiro/`. |
| 0:10–0:22 | 숫자 카드 → 실제 `.kiro/` 폴더 | Kiro reads rules from `.kiro/`. / When one stops working, Kiro may warn once in the terminal, then runs it anyway. (CLI 경고 줄은 0:48 장면에서 가리지 않는다. recording-notes.md) |
| 0:22–0:32 | 숫자 카드 크게 | I scanned **146** public repos that use Kiro. / **69%** have at least one dead rule. |
| 0:32–0:48 | Kiro IDE에서 데모 저장소 열기 → 패널에 유령 → 편집기 물결 밑줄 → 마우스 올려 근거 | **Still Kiroween** — for Kiro developers. / Dead rules become ghosts, with evidence. |
| 0:48–1:18 | **전후 비교 1 (핵심):** `tester.json`의 `toolsSettings`에 `npm publish` 금지 → 터미널 `kiro-cli ... npm publish --dry-run` → **실행됨** | My tester agent's file says: never `npm publish`. / But that line is in a block Kiro no longer reads. / **So it runs anyway.** |
| 1:18–1:40 | 방치 진행 연속 재생(`?record=1&sample=haunted-demo&rot=1&seconds=20`): 규칙 소품(왼쪽 위)에서 4톤 디더가 번짐 → 빙의된 에이전트의 붉은 눈과 깨지는 모델 배지 → 마지막 단계에서 방 전체 글리치, **붉은 눈 장면 2초 정지** | **작은 라벨 "Replay: neglect sped up"를 구간 내내 표시.** The longer a rule is ignored, the darker the office gets. / It starts at the rule — never at a healthy agent. |
| 1:40–1:58 | 퇴마: Quick Fix → 금지가 `permissions`로 옮겨짐 → 같은 명령 **거부됨** → 불이 다시 켜짐 | Exorcise it, and the rule moves where Kiro actually reads it. / **Now it's really denied.** |
| 1:58–2:05 | **전후 비교 2 (짧게):** 새 API 파일 저장 → 보안 훅 안 뜸 → 마이그레이션 → 뜸 | Same with old hooks: migrate, and they fire again. |
| 2:05–2:35 | 카드 "The twist" → 병렬 루프 기록 화면(빠르게) → 캐릭터 모델 배지 → PIPELINE_REPORT 숫자 강조 | **I didn't write this app. Kiro agents did.** / 5 specs, 5 agents in parallel, each with its own model and permissions. / **60 / 61** tasks by agents · **69** fresh sessions · 58 re-checks · **0** false completions caught · 2 fixed by the agent. (숫자는 촬영 직전 `npm run report` 값 그대로. 거친 편집이 2:45 이하일 때만 4초 카드 "Design evaluator: 6 rounds, 0 passed, human decides" 추가) |
| 2:35–2:47 | 자기 저장소 스캔(도그푸딩) → 실제로 잡힌 유령 1개 퇴마 | And yes — it found ghosts in its own repo. |
| 2:47–2:55 | 엔딩 카드: 웹 데모, GitHub, .vsix 링크 | **Still Kiroween** — keep your rules alive. |

## 촬영 체크
- [ ] 화면 해상도 1920×1080, Kiro IDE 확대 125%, 알림 끄기, 개인 정보 안 보이게
- [ ] 전후 비교 1·2는 **실제로 실행해서** 찍는다(`npm publish --dry-run`은 아무것도 배포하지 않는다). 결과가 예상과 다르면 자막을 실제 결과에 맞춘다
- [ ] 2:05 숫자는 촬영 직전 `npm run report` 값
- [ ] 2:35 도그푸딩 자막은 `npm run self-scan` 결과를 보고 확정
- [ ] 장면은 웹 데모 960px(정확히 2배)로 녹화하고, 확대 컷은 정수 배율로(비정수 배율이면 디더가 뭉개짐)
- [ ] 마지막 단계의 붉은 눈 정지 장면은 첫 8초 훅 후보로도 따로 저장
- [ ] 모델 배지의 "GPT" 등 제3자 상표는 개발 세션 결정 전까지 2:05 장면 촬영 보류. 터미널·리포트 화면의 모델 이름은 크롭. 자막에 모델 회사 이름 금지
- [ ] 화면의 브라우저 로고, 알림, Dock, 사용자 이름·경로(`/Users/...`) 가리기. 외부 음악 없음(직접 합성한 퍼블릭 도메인 멜로디만). AI 생성 소재가 있으면 YouTube 설명란에 표시
- [ ] 글쓰기용 별도 클립: 어두워지는 장면(1:18), 퇴마 후 복귀(1:40), 마지막 단계 붉은 눈 정지 장면(+스틸), 리포트 숫자 화면
- [ ] 업로드 후 YouTube URL·영상 길이·최종 숫자를 글쓰기 세션에 전달
- [ ] 마지막 길이 2:50 근처, 3:00을 넘으면 1:18 번짐 장면부터 줄이기
- [ ] YouTube 공개(Public), 설명란에 저장소·데모 링크
