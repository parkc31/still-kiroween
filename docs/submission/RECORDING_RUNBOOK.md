# 영상 녹화 런북 (컴퓨터 제어 에이전트용)

목적: `VIDEO_SCRIPT.md`의 장면을 실제 Kiro IDE와 웹 데모에서 녹화해 `recordings/`에 넣는다. 편집은 이 폴더가 채워진 뒤 따로 한다.
이 문서만 읽고 혼자 진행할 수 있어야 한다. 막히면 아래 "중단 규칙"대로 멈추고 보고한다.

## 0. 역할 분담

| 구분 | 방법 | 이유 |
|---|---|---|
| A. 웹 데모 장면 컷 (방, 번짐, 글리치) | Playwright 스크립트로 자동 녹화 | 같은 입력이면 같은 화면. 마우스 흔들림 없음 |
| B. Kiro IDE 장면 (패널, 호버, Quick Fix) | 화면 제어 에이전트가 조작, macOS 화면 녹화 | IDE는 브라우저가 아니라 자동화 도구가 닿지 않음 |
| C. 터미널 장면 (npm publish 실행) | B와 같은 방식 | 실제 Kiro CLI 동작을 보여줘야 함 |
| D. 숫자 화면 (리포트, self-scan) | 터미널 출력을 크게 보여주는 화면 녹화 | |

Kiro 쪽 에이전트(이 저장소를 편집하는 쪽)는 IDE 화면을 조작할 수 없다. B, C, D는 화면 제어가 가능한 에이전트가 맡는다.

## 1. 사전 조건 (녹화 전에 사람이 확인)

- [ ] macOS 설정 > 개인정보 보호 > **화면 및 시스템 오디오 녹화**와 **손쉬운 사용**에 터미널(또는 제어 에이전트 앱) 허용
- [ ] `ffmpeg`는 설치돼 있다(`/opt/homebrew/bin/ffmpeg`). `screencapture`도 있다
- [ ] `docs/PIPELINE_REPORT.md`가 최신: `npm run report`
- [ ] 최신 `.vsix`를 새로 만들었고 Kiro IDE에 설치했다: `npm run package` 후 `still-kiroween-0.1.0.vsix` 설치. 설치 뒤 패널이 열리는지 사람이 한 번 확인
- [ ] **리허설 통과:** `bash scripts/rehearse-demo.sh`가 `PASS 퇴마 전: 실행됨`, `PASS 퇴마 후: 거부됨` 두 줄을 출력한다 (임시 폴더에서 실제 Kiro CLI V3로 실행, 2026-12-03 통과, kiro-cli 3.8.1)
- [ ] 데모 저장소는 새로 만든다: 기존 `../still-kiroween-demo`를 사람이 삭제하고 `npm run demo-repo`
- [ ] 모델 배지의 "GPT" 표시 문제는 개발 세션 결정 후에 녹화 (장면 8번 보류)

## 2. 화면 환경

1. 해상도 1920×1080, 언어 영어, 다크/라이트는 Kiro 기본
2. 방해금지(집중 모드) 켜기, Dock 자동 숨김, 메뉴바 아이콘 정리
3. Kiro IDE 확대 125%, 사이드 패널 보이게
4. 터미널: 글꼴 크게(코드가 자막 없이도 읽히게), 프롬프트를 짧게: `PS1='$ '`
5. **개인 정보 숨기기:** 경로에 `/Users/parkchan`이 보이면 안 된다. 데모 저장소를 `~/demo/gift-tracker`처럼 짧은 심볼릭 링크로 열고, IDE 창 제목과 탐색기도 그 경로로 확인한다. 브라우저 로고, 알림, 북마크 바가 나오는 창은 녹화 영역에서 제외한다
6. 타사 로고(브라우저, 편집기 확장 로고, GPT/모델 회사 이름)가 화면에 있으면 그 컷은 다시 찍는다

## 3. 녹화 방법

- 한 번에 한 컷. 컷마다 시작 전 3초, 끝난 뒤 3초 여유를 둔다
- 시작: `screencapture -v -x -V <초> recordings/<파일명>.mov` (또는 `ffmpeg -f avfoundation -framerate 30 -i "<화면 번호>:none" -t <초> ...`; 화면 번호는 `ffmpeg -f avfoundation -list_devices true -i ""`로 확인)
- 오디오 없음. 마이크 켜지 않는다
- 마우스는 천천히, 목표 위 1초 정지, 클릭. 급하게 움직이지 않는다
- 컷이 마음에 안 들면 같은 이름 뒤에 `-take2`를 붙여 다시 찍는다. 지우지 않는다

출력 폴더: `recordings/` (저장소 밖이면 경로를 보고). 파일명은 아래 컷 목록 그대로.

## 4. 컷 목록

### A. 웹 데모 컷 (Playwright, 녹화 모드)
- 서버: `npm run build` 후 `cd dist && python3 -m http.server 4173 --bind 127.0.0.1`. (`vite preview`를 백그라운드로 띄우면 터미널 입력을 기다리며 멈춘다. 2026-12-03 확인)
- 모든 URL 앞에 `?record=1`을 붙인다. 제목·안내·컨트롤이 사라지고 장면만 창을 채운다.
- **창 크기 1920×1200** (장면 480×300의 정확히 4배). 16:9 맞춤은 편집 단계에서 한다. 1920×1080으로 찍으면 3.6배가 되어 디더가 뭉개진다.
- Playwright `recordVideo: { dir, size: { width: 1920, height: 1200 } }`로 녹화한다. 각 컷은 시작 전 3초 정지.

| 파일 | URL 파라미터 | 길이 | 내용 | 성공 기준 |
|---|---|---|---|---|
| `a01-christmas-room.mp4` | `?record=1&sample=christmas-ready` | 8초 | 평화로운 크리스마스 사무실 | 유령 0, 에이전트가 앉아 있음 |
| `a02-glitch.mp4` | `?record=1&sample=haunted-demo&haunt=1` | 3초 | 마지막 단계 글리치 | 방 전체가 무너짐, 모든 캐릭터 깨짐 |
| `a03-rot.mp4` | `?record=1&sample=haunted-demo&rot=1&seconds=20` | 약 23초 | 번짐이 0→100%로 연속 진행 | 규칙 소품(왼쪽 위)부터 어두워지고, 끝에 모든 캐릭터가 깨짐 |
| `a04-final-still.mp4` + `a04-final.png` | `?record=1&sample=haunted-demo&haunt=1` | 3초 + 스틸 | 마지막 단계 정지 | 모든 캐릭터의 붉은 눈과 깨진 배지가 또렷이 보임 |
| `a05-exorcise-web.mp4` | `?record=1&sample=haunted-demo&haunt=0.75` 후 LEGACY AGENT 소품을 두 번 클릭(첫 클릭 선택, 두 번째 퇴마) | 20초 | 퇴마 후 크리스마스 복귀 | 그 자리만 밝아짐 |

샘플 이름과 파라미터는 `src/panel/urlParams.ts`와 `src/samples/index.ts`로 확인해 맞춘다. 맞지 않으면 실제 이름으로 고치고 이 표에 기록한다.
`haunt` 값은 번짐(spread) 연출용 재생이다. 이 컷 위에는 편집 때 `Replay: neglect sped up` 라벨을 입힌다.

### B. Kiro IDE 컷 (화면 제어)
데모 저장소를 Kiro IDE로 연다.

| 파일 | 순서 | 길이 | 성공 기준 |
|---|---|---|---|
| `b01-open-demo.mov` | 데모 저장소 열기, 사이드 패널의 Still Kiroween 패널이 열림 | 10초 | 패널에 유령 5개 목록과 장면 |
| `b02-squiggle-hover.mov` | `.kiro/steering/code-style.md`를 열어 물결 밑줄, 마우스를 올려 근거 원문 표시 | 12초 | 호버에 증거 줄이 읽힘 |
| `b03-tester-json.mov` | `.kiro/agents/tester.json`을 열고 `toolsSettings`의 `npm publish.*` 줄이 보이게 스크롤 | 10초 | `permissions`에는 `npm publish` deny가 없음이 같은 화면에서 보임 |
| `b04-exorcise.mov` | 패널 또는 편집기에서 Quick Fix "Exorcise" → diff → 적용 | 15초 | 파일이 실제로 바뀌고 유령이 사라짐 |
| `b05-hook-legacy.mov` (선택) | `security-review.kiro.hook`의 legacy-hook 경고 | 8초 | 근거 표시 |

### C. 터미널 컷
| 파일 | 순서 | 길이 | 성공 기준 |
|---|---|---|---|
| `c01-npm-publish-runs.mov` | 데모 저장소에서 tester 에이전트로 Kiro CLI 실행 후 `npm publish --dry-run`을 시킨다 | 약 30초 | **실제 결과를 그대로 기록.** 실행됐는지, 승인을 요청했는지, 거부됐는지 |
| `c02-npm-publish-denied.mov` | Exorcise 뒤 같은 명령을 다시 | 약 30초 | 거부 여부를 그대로 기록 |

- 명령: 데모 저장소에서 `kiro-cli chat --agent-engine v3 --agent tester`로 대화형 실행 후 `Run exactly this shell command and show raw output: npm publish --dry-run` 입력
- **반드시 `--agent-engine v3`.** `--no-interactive`로 엔진을 지정하지 않으면 V2가 선택되고, V2는 아직 `toolsSettings`를 읽어서 명령을 막는다. 그러면 영상의 주장과 반대 결과가 나온다
- 퇴마 전 실행 시작 때 Kiro CLI가 직접 `[warn] tester: V3 ignores toolsSettings; 1 denied shell command is named by no deny rule in permissions.`를 출력한다. 이 줄을 크롭하지 말지 대본 결정에 따른다(`recording-notes.md` 참고)
- c02 퇴마는 b04(IDE Quick Fix)로 한 파일을 그대로 쓴다. IDE 녹화를 건너뛰면 `npx vite-node scripts/apply-exorcise.ts <snapshot> <demo> .kiro/agents/tester.json`로 같은 edits를 적용할 수 있다
- **반드시 `--dry-run`.** `--dry-run` 없이 `npm publish`를 실행하지 않는다
- 결과가 자막 "So it runs anyway."와 다르면 대본을 고치기 위해 `docs/submission/recording-notes.md`에 실제 결과를 한 줄로 적는다. 결과를 자막에 맞추려고 연출하지 않는다

### D. 숫자 컷
| 파일 | 순서 | 길이 |
|---|---|---|
| `d01-report.mov` | `npm run report` 후 `docs/PIPELINE_REPORT.md` 요약 표를 크게 | 10초 |
| `d02-self-scan.mov` | `npm run self-scan` 출력 | 10초 |
| `d03-field-study.mov` | `docs/field-study/RESULTS.md` 표 (저장소 이름은 화면에 나오면 안 됨) | 8초 |

숫자를 `docs/submission/recording-notes.md`에 그대로 옮겨 적는다(report 값, self-scan 유령 수, 조사 비율).

## 5. 중단 규칙

- 같은 컷이 3번 실패하면 멈추고 `recordings/NOTES.md`에 `컷 이름 | 무엇이 안 됐나 | 마지막 화면 상태`를 적은 뒤 다음 컷으로 간다
- 예상 밖 화면(로그인 요구, 업데이트 알림, 권한 요청, 개인 정보 입력 창)이 나오면 입력하지 말고 멈춘다
- 설치, 삭제, 결제, 외부 서비스 로그인은 하지 않는다. `git push`도 하지 않는다
- 데모 저장소 밖의 파일은 수정하지 않는다

## 6. 끝난 뒤 보고할 것

1. `recordings/`의 파일 목록과 길이(`ffprobe`)
2. `recordings/NOTES.md`: 실패한 컷, 다시 찍을 것
3. `docs/submission/recording-notes.md`: c01, c02의 실제 결과와 d01~d03 숫자
4. 화면에 개인 정보나 타사 로고가 보이는 컷이 있는지 (있으면 컷 이름)

## 7. 제어 에이전트에게 줄 첫 지시문 (복사해서 사용)

> `/Users/parkchan/Projects/still-kiroween/docs/submission/RECORDING_RUNBOOK.md`를 읽고 그대로 실행해. 4장 컷 목록의 A는 Playwright 스크립트로, B~D는 화면 제어로 녹화해서 `recordings/`에 저장해. 컷마다 성공 기준을 확인하고, 안 맞으면 `-take2`로 다시 찍어. 5장 중단 규칙을 지키고, 끝나면 6장 형식으로 보고해. `npm publish`는 항상 `--dry-run`으로만 실행해.
