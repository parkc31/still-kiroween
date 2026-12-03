# 원격 제출 실행서 (Claude가 이 Mac을 화면 제어로 조작할 때)

> 대상: 이 Mac의 브라우저(로그인된 상태)와 터미널을 조작할 수 있는 Claude.
> 마감: **2026-12-04 14:00 PT = 한국 12/5(토) 07:00.** 목표는 12/4 22:00 KST까지 전부 끝내기.
> 저장소: `~/Projects/still-kiroween`. 모든 명령은 이 폴더에서 실행한다.

## 사람이 Claude에게 보낼 첫 메시지 (그대로 복사)

```
~/Projects/still-kiroween/docs/submission/remote/RUNBOOK.md 를 처음부터 끝까지 읽고, "단계" 순서대로 Kiroween 2026 제출을 진행해 줘.
규칙: 내 글(LinkedIn 글, 블로그 본문)은 한 글자도 고치지 말고 붙여 넣기만 해. 비밀번호는 입력하지 마. 로그인, CAPTCHA, 결제, 약관 동의, 예상과 다른 화면이 나오면 멈추고 나에게 물어봐.
각 단계가 끝날 때마다 무엇을 했고 어떤 URL이 나왔는지 한 줄로 보고해.
```

## 지켜야 할 규칙
1. **본인 글은 고치지 않는다.** `out/social/linkedin-post.txt`와 블로그 본문은 그대로 붙인다. Social Blitz는 "AI가 쓴 글이 아닌 본인 생각"을 심사한다. 오타처럼 보여도 고치지 않는다.
2. **비밀번호·인증 코드를 입력하지 않는다.** 로그인 화면, 2단계 인증, CAPTCHA가 나오면 멈추고 사람에게 넘긴다.
3. **약관·자격 확인 체크박스**(Devpost 규칙 동의 등)는 사람에게 "체크해도 되나요?"라고 물은 뒤에만 체크한다.
4. **수정해도 되는 파일은 `docs/submission/remote/urls.json` 하나뿐이다.** 코드, 다른 문서는 건드리지 않는다.
5. **URL이 생길 때마다** `urls.json`에 넣고 `node docs/submission/remote/build.mjs` → `node docs/submission/remote/check.mjs`를 다시 돌린다. `FAIL`이 하나라도 있으면 다음 단계로 가지 않는다.
6. 붙여 넣을 파일은 모두 `docs/submission/remote/out/` 안에 있다. 파일 내용은 터미널에서 `pbcopy < 파일`로 클립보드에 복사한 뒤 붙여 넣는다.

## 단계 0. 준비 (터미널, 2분)
```bash
cd ~/Projects/still-kiroween
node docs/submission/remote/build.mjs
node docs/submission/remote/check.mjs
```
- 기대 결과: 마지막 줄이 `OK: 0 fail, ...`. `TODO`는 아직 생기지 않은 URL과 사람에게 물을 항목이라 괜찮다.
- `FAIL`이 있으면 멈추고 그 줄을 사람에게 보여 준다.
- 학교 이메일·학년은 `private.json`에 있다(커밋하지 않는 파일. 절대 `git add` 하지 않는다). `urls.json`의 `kiroween2025Registered`가 `null`이면 사람에게 "Kiroween 2025에 등록한 적이 있나요?"라고 묻고 `true`/`false`로 채운다.

## 단계 1. 영어 블로그 → dev.to (10분)
1. https://dev.to/new 를 연다. 로그인이 필요하면 멈춘다.
2. 편집기가 front matter(`---` 블록)를 받는 "Basic markdown" 모드인지 확인한다. 아니면 설정(톱니바퀴 → Editor version: Basic markdown)으로 바꾼다.
3. `pbcopy < docs/submission/remote/out/blog-en/devto-markdown-with-front-matter.md` → 편집기 전체에 붙여 넣는다.
4. **Preview**에서 확인한다:
   - 커버 이미지(크리스마스 사무실)가 보인다.
   - 본문 이미지 2장이 보인다.
   - 맨 아래에 유튜브 영상이 임베드된다.
   - 첫 줄이 *This post was written as part of the Kiroween 2026 hackathon.* 이다.
5. **Publish**. 주소창의 글 URL을 `urls.json`의 `blogEn`에 넣고 단계 0의 두 명령을 다시 돌린다.
- 편집기가 front matter를 받지 않는 경우: 제목은 `out/blog-en/title.txt`, 태그는 `out/blog-en/tags.txt`(최대 4개), 커버는 `docs/readme/cover-1000x420.png` 업로드, 본문은 `out/blog-en/body-devto.md`.

## 단계 2. 한국어 블로그 → velog (10분)
1. 단계 1을 끝내고 다시 build를 돌린 뒤 진행한다(한국어 글의 "영어판" 링크가 채워져야 한다). `out/blog-ko/body-velog.md`에 `[[dev.to URL]]`이 남아 있으면 멈춘다.
2. https://velog.io/write 를 연다. 로그인이 필요하면 멈춘다.
3. 제목: `out/blog-ko/title.txt`. 태그: `out/blog-ko/tags.txt`의 4개를 하나씩 입력.
4. 본문: `pbcopy < docs/submission/remote/out/blog-ko/body-velog.md` → 붙여 넣기. 오른쪽 미리보기에서 이미지 2장이 보이는지 확인한다.
5. **출간하기** → 공개 설정 **전체 공개** → 출간. 글 URL을 `urls.json`의 `blogKo`에 넣고 build/check.

## 단계 3. Social Blitz → LinkedIn (5분)
1. https://www.linkedin.com/feed/ 를 연다. 로그인된 계정의 프로필이 **https://www.linkedin.com/in/chan-park-937b113b2** 인지 확인한다. 다르면 멈춘다(규칙: 소셜 계정이 제출 정보와 다르면 탈락할 수 있다).
2. **Start a post**(게시물 작성) → `pbcopy < docs/submission/remote/out/social/linkedin-post.txt` → 붙여 넣기.
   - 글의 **맨 처음 글자가 `#KiroweenHackathon26`** 인지 확인한다. 앞에 공백이나 다른 글자가 붙으면 지운다(이것만은 고쳐도 된다).
3. 미디어 추가: `docs/submission/remote/out/social/linkedin-clip.mp4`(23초 영상)를 올린다. 실패하면 `docs/readme/stage-3-final.png` 이미지로 대신한다.
4. 공개 범위 **Anyone**(전체 공개)로 **Post**.
5. 올린 글의 `…` → **Copy link to post** → `urls.json`의 `social`에 넣고 build/check.

## 단계 4. Devpost 제출 (20분)
1. https://kiroween.devpost.com/ → **Enter a submission**(이미 시작한 프로젝트가 있으면 그 프로젝트의 **Edit**). 로그인이 필요하면 멈춘다.
2. 아래 표대로 채운다. 파일은 모두 `docs/submission/remote/out/devpost/`.

| Devpost 칸 | 넣을 것 |
|---|---|
| Project name | `01-project-name.txt` |
| Elevator pitch (200자) | `02-elevator-pitch.txt` |
| Thumbnail (3:2) | `thumbnail-3x2.png` 업로드 |
| About the project (Markdown) | `03-about-the-project.md` 전체 |
| Built with | `04-built-with.txt`의 줄마다 태그 하나씩 입력 |
| "Try it out" links | `05-try-it-out-links.txt`의 3개 URL을 한 칸씩 |
| Image gallery | `gallery-1` ~ `gallery-5` 순서대로 업로드 |
| Video demo link | `06-video-url.txt` |
| 해커톤 추가 질문들 | `08-additional-info.md`를 보며 질문마다 해당 줄을 넣는다 |
| How Kiro was used (또는 비슷한 이름의 긴 글 칸) | `07-how-kiro-was-used.md` 전체 |
| Testing instructions | `09-testing-instructions.txt` |

3. 부문은 **Costume Contest**. 보너스는 **Best Student Project, Bonus Blog, Social Blitz**에 표시한다. 그 밖의 보너스(Startup, Kiro Crew)는 표시하지 않는다. Kiroween 2025 참가 질문은 `urls.json`의 값대로 답한다.
4. 학생 정보 칸이 `[[ASK USER]]`로 남아 있으면 사람에게 묻고 채운다.
5. 약관·자격 동의 체크박스가 나오면 사람에게 확인받는다.
6. **Save draft**(임시 저장) → **Preview**로 확인한다:
   - 썸네일·갤러리 이미지가 보인다.
   - 영상이 재생된다.
   - About 본문의 표와 코드 블록이 깨지지 않았다(깨지면 사람에게 보여 준다).
   - 블로그 URL과 소셜 URL이 실제 글로 열린다.
7. 모두 맞으면 **Submit**. 제출된 프로젝트 페이지 URL을 `urls.json`의 `devpost`에 넣는다.
   - 마감 전까지는 제출 후에도 고칠 수 있다. 마감 뒤에는 고칠 수 없다.

## 단계 5. 마무리 (3분)
```bash
node docs/submission/remote/build.mjs
node docs/submission/remote/check.mjs --final
git add docs/submission/remote/urls.json
git commit -m "docs(submission): 게시 URL 기록 (블로그, 소셜, Devpost)"
git push origin main
```
- `--final`은 빈 URL도 실패로 센다. 마지막 줄이 `OK: 0 fail, 0 todo`여야 한다.
- push는 이 한 커밋만 올린다. `git status`에 다른 변경이 보이면 그 파일은 add하지 않는다.

## 사람에게 할 최종 보고 (형식)
```
- dev.to: <URL>
- velog: <URL>
- LinkedIn: <URL>
- Devpost: <URL> (Submitted / Draft)
- check --final: OK 또는 남은 항목
- 사람이 직접 확인할 것: <있으면>
```
