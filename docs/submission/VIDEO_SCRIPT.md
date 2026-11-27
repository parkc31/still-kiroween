# 영상 대본 (2:50 목표, 3:00 미만 필수)

규칙: 실제 기기(Kiro IDE)에서 동작하는 모습이 중심. 허락 없는 음악·상표 금지. 공포 연출 참고 게임 이름 금지. 자막은 영어.
녹화: 12/3, 데모 저장소(`npm run demo-repo` → Kiro IDE로 열기), 웹 데모, tmux 병렬 화면, `docs/PIPELINE_REPORT.md`.
음악: 쓰지 않거나 YouTube Audio Library처럼 라이선스가 분명한 것만. 효과음 위주가 안전.

| 시간 | 화면 | 내레이션 (영어) |
|---|---|---|
| 0:00–0:08 | 아늑한 클레이 사무실, 캐릭터들이 일하는 중. 큰 자막 | "Halloween's over. Your October rules aren't." |
| 0:08–0:28 | 숫자 카드 2장 → 실제 `.kiro/` 폴더 | "I sampled public repos that use Kiro. 82% of those with hooks still carry pre-1.0 hook files. 71% of those with agent profiles still carry fields Kiro no longer reads. [[main study number]] The files look fine. Parts of them just don't work anymore." |
| 0:28–0:45 | Kiro IDE에서 데모 저장소 열기 → 패널에 유령 5개, 편집기 물결 밑줄, 마우스 올려 근거 | "Still Kiroween is a Kiro IDE extension. It turns those rules into ghosts — with the evidence right in the editor." |
| 0:45–1:15 | **전후 비교 1 (핵심)**: `tester.json`의 `toolsSettings`에 `npm publish` 금지가 보임 → `kiro-cli chat --v3 --agent tester "run npm publish --dry-run"` → **실행됨**. 화면의 tester는 좀비 | "My tester agent's file says: never npm publish. But that line lives in a block Kiro stopped reading — so it runs anyway." |
| 1:15–1:35 | 시간 슬라이더로 방치 재생 20초: 업무 카드 판에서 번지는 디더링, 틈 사이 실루엣 | "The longer you ignore it, the further the rot spreads — from the rule, never from a healthy agent." |
| 1:35–1:55 | 퇴마: Quick Fix → 금지 규칙이 `permissions`로 옮겨지고 예전 블록 삭제 → 같은 명령 **거부됨**. 조각이 맞춰지며 크리스마스 복귀 | "Exorcise it, and the rule moves to where Kiro actually reads it. Now it's really denied." |
| 1:55–2:05 | **전후 비교 2 (짧게)**: 새 API 파일 생성 → 보안 훅 안 뜸 → 마이그레이션 → 뜸 | "Same with hooks: migrate it, and it fires again." |
| 2:05–2:35 | 반전: tmux 5분할 루프 화면(빠르게), 캐릭터에 모델 배지, PIPELINE_REPORT 숫자 4개 강조 | "Here's the twist: I didn't write this app. Kiro agents did — five in parallel, each with its own spec, model and permissions, while I studied for exams. [[n]] tasks, [[n]] human interventions, [[n]] blocked commands, [[n]] false 'done' claims caught." |
| 2:35–2:48 | 자기 저장소 스캔(도그푸딩) → 실제로 잡힌 유령 1개 퇴마 | "And yes — it found ghosts in its own repo." |
| 2:48–2:55 | 링크 화면 (웹 데모, GitHub, .vsix) | "Still Kiroween. Keep your rules alive." |

## 촬영 체크
- [ ] 화면 해상도 1920×1080, 글자 크기 키우기 (Kiro IDE 확대 125%)
- [ ] 알림 끄기, 개인 정보 안 보이게 (이메일, 다른 탭)
- [ ] 전후 비교 1·2는 **실제로 실행해서** 찍는다(`npm publish --dry-run`은 아무것도 배포하지 않는다). 결과가 예상과 다르면 대본을 실제 결과에 맞춘다
- [ ] 2:05 숫자는 촬영 직전 `npm run report` 값
- [ ] 마지막 길이 2:50 근처, 3:00 넘으면 번짐 장면부터 줄이기
- [ ] YouTube 공개(Public), 설명란에 저장소·데모 링크, AI 생성 영상을 썼다면 그 사실
