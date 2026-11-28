# 설치와 실행 — 이 순서대로만 하면 된다

**크레딧이 오는 날부터 제출까지의 순서는 `docs/GO.md`**, 자세한 설명은 **`docs/AUTONOMY.md`**. 여기에는 칠 명령만 적는다. (macOS 기준, 2026-11-27 새 폴더에서 처음부터 끝까지 시험함)

## A. 크레딧 오기 전 (총 40분)

```bash
# 0) 도구 (처음 한 번)
# (install-mac.sh가 Homebrew·node·tmux·coreutils·Kiro CLI·로그인까지 해 준다)

# 1) 저장소 받기 + 설치 한 번에 (GitHub: parkc31/still-kiroween, 이미 만들어져 있음)
curl -fsSL https://raw.githubusercontent.com/parkc31/still-kiroween/main/scripts/install-mac.sh -o /tmp/install-mac.sh
bash /tmp/install-mac.sh                    # ~/Projects/still-kiroween 에 clone → 도구·Kiro CLI·로그인·setup.sh

# 2) GitHub Pages 켜기 (한 번, 웹에서): 저장소 Settings → Pages → Source = "GitHub Actions"
#    → Actions 탭에서 "Deploy to GitHub Pages"가 초록색이면 https://parkc31.github.io/still-kiroween/

# 3) 모델 ID 확인 (1분)
kiro-cli chat          # 안에서 /model → 보이는 이름을 확인하고 /quit
#    → scripts/pipeline.free.conf 3번째 칸(모델 ID)을 실제 값으로 고친다

# 4) 리허설 (15~20분, 무료 크레딧 조금)
bash scripts/rehearsal.sh --free            # 모델 ID가 헷갈리면 먼저 --free --no-model
#    → 끝에 나오는 요약(.still-kiroween/rehearsal.md)을 Claude에게 붙여 주기

# 5) 데모 저장소 (1분, 영상 촬영용)
npm run demo-repo

# 6) 안전장치 점검 (1분, 크레딧 안 씀) — 마지막 줄이 SELFTEST PASS여야 한다
bash scripts/loop-selftest.sh
```

## B. 크레딧 들어온 날 (15분)

```bash
# 코드 등록: app.kiro.dev에 같은 계정으로 로그인한 상태에서 메일의 코드 링크 열기 → "Kiroupon successfully redeemed!"
kiro-cli chat                # /model 에 GPT-5.6 Sol/Terra/Luna가 보이는지 (크레딧이 있으면 플랜과 무관하게 열린다)
#    → scripts/pipeline.conf 모델 ID 확인
bash scripts/worktrees.sh    # spec 5개 작업 폴더
bash scripts/run-parallel.sh # 5개 동시 실행 (tmux 세션 'kiroween')
bash scripts/status.sh       # 언제든 진행률
```
리허설에서 "package.json 쓰기: 막히지 않음"이 나왔으면 실행 전에 `export KIRO_TRUST=scoped`.

## C. 체크포인트 (사람이 손대는 시점)

```bash
bash scripts/status.sh                       # 모두 done/waiting 이면
bash scripts/merge-specs.sh                  # main에 합치고 검증
bash scripts/kiro-loop.sh haunted-panel      # main 전용 작업 (통합·샘플·e2e·README)
bash scripts/kiro-loop.sh kiro-extension     # main 전용 작업 (실제 엔진·패키징)
bash scripts/human.sh "무엇을 했나"           # 사람이 손댈 때마다 한 줄 (리포트 숫자)
npm run report                               # docs/PIPELINE_REPORT.md
```

## D. 막혔을 때
- `BLOCKED.md`에 무엇이 막혔는지 적혀 있다. 그 줄과 로그 경로를 Claude에게 보여 주면 된다.
- 루프 종료 코드: 0 완료/머지 대기 · 2 진행 없음(정지) · 3 최대 반복 · 4 에이전트를 못 찾음

ECC 스타터 원본 라이선스: `.kiro/ECC-LICENSE`
