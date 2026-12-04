# 글 작성 상태 (2026-12-03 밤 KST, 전체 검토 후)

## 파일
| 글 | 파일 | 게시 위치 | 상태 |
|---|---|---|---|
| Devpost 설명 (영어) | `docs/submission/DEVPOST.md` | Devpost 양식 칸 + About 본문 | 완성. `[[...]]` 남음 |
| Kiro 활용 글 (영어) | `docs/submission/KIRO_WRITEUP.md` | Devpost 별도 칸 또는 About 끝 | 완성. 규칙 질문 순서대로 재배치 |
| 영어 블로그 | `docs/blog/BLOG_EN.md` | dev.to | 완성. 사람이 정리한 이야기 뼈대(시험 기간 → 리듬 → 쉬웠던 기술 → 어려웠던 디자인 → 다음엔)로 다시 씀 |
| 한국어 블로그 | `docs/blog/BLOG_KO.md` | velog | 완성. 같은 뼈대 |
| Social Blitz | `docs/submission/SOCIAL.md` | LinkedIn 또는 X | **직접 작성**(규칙이 본인 생각을 평가). 참고 사건 목록만 있음 |

## 글별 역할 (중복 줄이기)
- Devpost: 무엇이고 왜 좋은가. 대상 사용자, 기능, Costume 부문과 연출의 이유, 접근성, 제품 기술, 한계.
- Kiro 활용 글: 규칙의 질문 8개에 순서대로 답. Kiro 특유의 사실(V2 기본값, 자동 변환, ERANGE, `--resume`)과 숫자표.
- 블로그: 결정과 실패의 이야기. 핵심 문장 "Specs could control the code. They couldn't control whether it looked good."

## 이번 검토에서 고친 사실 오류 (원본 대조, 사실 검증 서브에이전트 + 직접 확인)
| 이전 글 | 실제 | 근거 |
|---|---|---|
| "156 tests passed" (확장 먹통 당시) | 전체 352개 | `LOG-2026-12-03.md` 9-1·9-5 (12/2 말 352, 병합 후 355) |
| "On the first real run Kiro rewrote eight profiles" | 11/27 **리허설**에서 | `PIPELINE_REPORT.md` 사람 개입 기록, events.jsonl 11/27 14:56Z |
| "All three became ghost types" | 두 개만(legacy-hook, legacy-agent). V2 기본값은 판정 종류가 아님 | product.md 판정 5종 |
| headless "without an agent name" → V2 | **하네스를 지정하지 않으면** V2 | `docs/AUTONOMY.md:74` |
| 블로그 JSON 조각 `["npm publish.*"]`만 | `["git push.*", "npm publish.*"]` + 변환 후 `permissions` | `scripts/make-demo-repo.sh:55-60` |
| "Kiro가 데모에서 npm publish 금지를 남겼다" | 데모는 변환 후 상태를 **재현**한 것. 실측은 11/28 `git push.*`만 있던 프로필 | tech.md 실측, make-demo-repo.sh |
| "18 repos had a profile like this"(금지 무효 사례) | 18개 모두 suspicious. **금지가 무시되는 scary 사례는 0개**. 17개는 다음 로드 때 Kiro가 변환 예정 | 146개 스냅샷을 `scan()`으로 다시 집계 (12/3 직접 실행) |
| 창 빛이 식고, 전구가 하나씩 꺼지고, 램프 하나, 벽에서 무언가 일어남 | **구현되지 않음.** 실제: 4톤 디더, 빙의 에이전트의 붉은 눈·깨지는 배지, 소품에서 에이전트로 다가가는 실루엣, 마지막 단계 전체 글리치 | `src/scene/` 검색(lamp/keeper 없음), `docs/readme/stage-*.png` |
| "Code draws the room" | 방 배경은 이미지(`bg-room.jpg`). 코드는 디더·눈·실루엣·라벨·움직임 | `src/scene/skins/clay-image/urls.ts` |
| 그림 "Higgsfield와 OpenAI" | 방·책상·소품은 OpenAI `image_gen`. Higgsfield 후보는 만들었다가 교체. **엘프 캐스트 도구는 기록 없음** | `docs/design/assets/MANIFEST.md`, `kiro-usage/main.md` |
| always steering = product, tech, structure, autonomy | 7개(+hackathon, security, coding-style). fileMatch 3, manual 8 | 각 파일 front matter |
| ECC steering 충돌을 "내 저장소의 유령" | 의미 충돌은 판정하지 않음(product.md). 읽어서 찾았다고 수정 | product.md |
| "0 false, 2 fixed by the agent" | "2 fixed"의 뜻이 불분명해 삭제(verify_failed 0건인데 verify_fixed 2건은 preflight 복구로 추정). 58·0만 사용 | `scripts/kiro-loop.sh:195`, pipeline-report.mjs:71 |
| 범위 경고 6건 "추적한 건 도구 부산물" | 5건 도구 출력 + 1건 재생성 샘플 | events.jsonl scope_violation |
| 테스트 419를 "PIPELINE_REPORT에서" | 리포트는 391. 419는 12/3 20:25 `npx vitest run` | 직접 실행 |
| 훅 975 | 리포트(05:48 UTC) 값. 12/3 저녁 `hooks.jsonl` 1,423 (write 1,157 · Stop 255 · self-scan 11) | `.still-kiroween/hooks.jsonl` |
| 표본 "not a perfect random draw" | 1,292개 코퍼스에서 150개 무작위 추출, clone된 146개 스캔. 한계는 "코드 검색이 모든 저장소를 색인하지 않는다" | `docs/field-study/README.md` |
| "옛 블록에 나중에 넣은 금지는 무시된다" (Devpost·Kiro 글·블로그 영·한) | 업그레이드가 다시 돌 때 `permissions`로 옮겨진다. 생성된 규칙을 손으로 고친 뒤에만 자동으로 옮기지 않는다(out of sync) | kiro.dev/docs/cli/v3/upgrade-agent "Refreshing upgraded agents", 12/4 kiro-cli 3.8.1 실측 |

## 채워야 할 자리
- `[[2,000]]` 디자인 크레딧 (Devpost, Kiro 글, 블로그 2편): `kiro.dev/account/usage`에서 날짜별로 확인
- `[[kiro.dev/account/usage]]` 계정 전체 크레딧 (Kiro 글 숫자표). 확인 못 하면 그 칸을 지운다
- GitHub Release `.vsix` URL, dev.to URL, Social 글 URL (YouTube는 12/3 밤 반영: https://youtu.be/4WKPetjhF8s)
- dev.to `cover_image` 절대 URL (약 1000×420)
- VOICE 2곳: 12/3 밤 본인 문장으로 채움(멈춘 에이전트를 본 순간, 마스코트를 엘프로 바꾼 이유)

## 숫자표 (제출 직전 다시 맞춘다)
| 값 | 글에 쓴 값 | 출처 |
|---|---|---|
| 코퍼스 / 표본 / 스캔 / 유령 있음 | 1,292 / 150 / 146 / 101 (69%) | `docs/field-study/README.md`, `RESULTS.md` |
| dead-path / legacy-hook | 52% / 27% | `RESULTS.md` |
| legacy-agent 있는 저장소 / 그중 금지 무효 | 18 / 0 | 스냅샷 재집계 |
| 에이전트 작업 / 세션 | 60 / 61 · 69 | `PIPELINE_REPORT.md` |
| 모델별 세션 | Terra 44 · Sol 14 · Luna 10 · Claude Sonnet 4.5 1 | events.jsonl iteration_start |
| 재확인 / 거짓 | 58 / 0 | 리포트 |
| preflight / 무결성(오탐) / 범위 / 정지 | 1 / 1 / 6 / 5 | 리포트 |
| 코드 머지 충돌 | 0 (append-only 기록 파일에서 3회) | `LOG-2026-12-02.md` 3-2 |
| 테스트 | 419 (79 파일) / 확장 먹통 당시 352 | vitest 실행 / LOG 12-03 |
| 훅 발동 | 1,423 | hooks.jsonl, 12/3 저녁 |
| 결정 기록 | 23줄 | `docs/decisions-auto.md` |
| 해커톤 크레딧 / 디자인 사용 | 4,000 / 약 [[2,000]] | 규칙, LOG / 사람 확인 필요 |

숫자가 바뀌면: `grep -n -E "419|352|1,423|60 ?/ ?61|\b58\b|2,000"`로 4개 글을 한 번에 찾는다.

## 점검 결과
- 다른 작품 이름: 0건. AI 글투 단어(delve, leverage, robust 등): 0건. em dash: 공식 한 줄 소개 1곳만.
- 블로그 상 조건 문장: BLOG_EN, BLOG_KO에 있음.
- 모델·도구 이름은 실제 사용한 것으로 명시. 상표 금지는 영상에만 적용된다.

## 사람이 확인하거나 할 일 (중요한 순서)
1. **영상 대본이 구현되지 않은 장면을 찍게 돼 있다.** `VIDEO_SCRIPT.md` 1:18~1:40의 "창 빛이 식고 → 전구가 하나씩 꺼지고 → 램프 하나만 → 규칙지기 등장"과 34·37줄의 "규칙지기 정지 장면"은 코드에 없다. 영상 세션에 실제 연출(4톤 디더가 소품에서 번짐, 빙의 에이전트의 붉은 눈과 깨지는 배지, 다가오는 실루엣, 마지막 단계 전체 글리치)로 바꾸라고 전달해야 한다.
2. **`deadPath.ts` 수정과 테스트를 커밋한다.** 글이 "탐지기를 고치고 테스트를 추가한 뒤 조사했다"고 말한다. 지금 배포된 빌드에도 이 수정이 없다.
3. **`docs/readme/stage-*.png`를 커밋한다.** 블로그 이미지가 raw.githubusercontent URL을 쓰는데 이 파일들은 아직 추적되지 않는다. 아니면 dev.to와 velog에 직접 올린다.
4. 크레딧 숫자 확인(`[[2,000]]`), 엘프 그림 도구 확인. 두 이미지 도구 약관이 공개 사용을 허용하는지 확인.
5. 제출 직전 `npm run report -- --tests`를 돌리고 위 표와 맞춘다. 리포트가 391·975로 남아 있으면 README와 글이 어긋난다.
6. `README.md`의 테스트 수(391)와 "tampering caught"류 문구, `power/plugin.json`의 `<owner>` 자리표시자.
7. Devpost About 본문이 약 1,700단어다. 표와 코드 블록이 포함된 길이라 그대로 둬도 되지만, 더 줄이려면 Accomplishments를 3줄로 줄인다.

## 영상도 Kiro로 만들었다 (2026-12-03 밤 추가)
- 글 4편에 짧게 명시했다: DEVPOST "How we built it", KIRO_WRITEUP 요약과 "Kiro IDE, CLI, Web and Crew", BLOG_EN·BLOG_KO "공부, 확인, 결정" 절 끝.
- 근거: Kiro IDE 세션 `sess_48b6ea79…`("비디오 자막 대사 구성하기", vibe 모드, Auto 모델, 12/3), `recordings/tools/`(ffmpeg 화면 녹화 `lib.sh`, 전체 자동 녹화 `all.sh`, cliclick·osascript로 IDE 클릭, Playwright 프레임·자막 `edit/webframes.mjs`·`overlays.mjs`, 합성 `edit/compose.sh`). 최종본 `recordings/out/still-kiroween-demo.mp4`는 1920×1080, 2분 32초(12/3 23:40).
- 확인할 것:
  1. `recordings/`는 `.git/info/exclude`로 제외돼 있어 저장소에 없다. 글이 "스크립트"를 언급하므로, 심사위원이 볼 수 있게 `recordings/tools/`만 커밋하는 것을 권한다(mp4는 제외).
  2. 위 최종본(23:40)에는 오디오 트랙이 없다. 그 뒤에 `edit/carol.py`(Silent Night, 1818년 작곡, 퍼블릭 도메인 멜로디를 코드로 합성)가 생겼다. 음악이 들어간 최종본을 올린다면 YouTube 설명란에 "public-domain melody (Silent Night, 1818), synthesized in code"를 적는다. 글에는 음악을 쓰지 않았다.
  3. YouTube 설명란에 "This video was produced by a Kiro IDE session (recording, captions and editing)"을 적는다. README Disclosure의 "AI-generated media is labeled in the video description"과 맞추기 위해서다.

## 12/4 새벽 반영
- 영상: 영어 https://youtu.be/4WKPetjhF8s (Devpost, BLOG_EN, BLOG_KO), 한국어 https://youtu.be/0Zzu_he2oh8 (BLOG_KO). 한국어 링크는 외부 조회가 403이라 공개 여부를 확인하지 못했다.
- `.vsix` 링크: https://github.com/parkc31/still-kiroween/releases/latest (릴리스를 만들어야 열린다. 12/4 기준 릴리스 0개).
- 크레딧: 본인 추정 "디자인에 하루 약 2,000"을 그대로 쓴다. 로컬 Kiro 세션 기록(191개)으로는 전체 3,467, 12/3 하루 2,482이고 대부분 장면·디자인 세션이다. Kiro 활용 글 숫자표에 이 값을 넣었다.
- 숫자 갱신: 테스트 433(81 파일), 훅 1,457(write 1,167 · Stop 279 · self-scan 11).
- 이미지: `docs/readme/stage-1-cute.png`·`stage-2-rotting.png`·`stage-3-final.png`·`stage-4-exorcised.png`를 현재 엘프 화면으로 교체(영상 클립 `recordings/out/gif/`에서 추출), `demo.gif`(12초, 어두워짐 → 퇴마), `cover-1000x420.png`(dev.to 커버) 추가. 블로그 이미지·커버는 raw.githubusercontent URL이라 push 후에 열린다.
- 남은 URL: dev.to(또는 영어 블로그 게시 위치), Social Blitz 글.
