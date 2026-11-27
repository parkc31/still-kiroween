---
inclusion: always
name: kiroween-hackathon
description: Kiroween 2026 해커톤 제약과 심사 기준. 모든 대화에 적용.
---

# Kiroween 2026 — 항상 지킬 것

## 마감과 범위
- 제출 마감: 2026-12-04 14:00 PT (한국 12/5 토 07:00). 연장 없음.
- 1인 개발. 기능을 더하기 전에 "데모 영상 3분 안에 보여줄 수 있나?"부터 묻는다. 못 보여주면 만들지 않는다.
- 12/2(수) 07:00(마감 72시간 전) 기능 동결. 이후로는 버그 수정, 배포, 영상, 글, 레포 정리만.

## 심사 기준 (가중치 비공개, 다섯 개 모두 챙긴다)
1. Potential Impact  2. Technological Implementation  3. Design  4. Innovation/Idea  5. Presentation

## 제출 필수 조건
- 공개 GitHub 저장소 + OSI 오픈소스 라이선스(저장소 About에 보이게).
- 저장소 루트의 `/.kiro` 폴더는 절대 .gitignore에 넣지 않는다. specs, hooks, steering 사용 흔적이 보여야 한다.
- 실행 가능한 앱 URL, 3분 미만 YouTube 공개 데모 영상(저작권 음악·타사 상표 금지), Kiro 활용 설명 글.

## Kiro 활용 기록
- 의미 있는 작업(스펙 작성, 훅으로 잡은 버그, 스티어링 덕에 바뀐 결과, MCP 사용)이 끝날 때마다
  `docs/kiro-usage/<브랜치 이름>.md`에 날짜, 사용한 Kiro 기능, 무엇이 좋아졌는지, 숫자 한 줄씩 추가한다.
  (병렬 브랜치끼리 같은 파일을 고치지 않게 하려는 것. 제출 직전에 docs/KIRO_USAGE.md로 합친다.)
- 스펙 주도 개발과 바이브 코딩을 어디에 각각 썼는지 구분해서 적는다. 제출 글의 재료가 된다.

## 테스트
- 80% 커버리지 TDD는 강제하지 않는다(`#testing`으로 필요할 때만 호출).
- 대신 핵심 로직 하나에 property-based test를 넣는다(심사 글에서 언급되는 항목).

## 방향 (2026-11-26 확정, v2): Costume Contest — Still Kiroween
- 제품: `.kiro`의 낡은 규칙을 유령으로 보여주고 방치할수록 규칙 자리부터 공포가 번지는 **Kiro IDE 확장** + 같은 패널의 **웹 데모**(심사용 URL).
- 이 앱은 통제된 Kiro 에이전트 파이프라인(spec 4개 병렬, 권한 규칙, 무인 루프)으로 만든다. 그 통제를 숫자로 남긴다 (`npm run report`).
- 화풍 확정: 소프트 3D 클레이 + 벅샷 룰렛식 공포 (design.md). 세부 에셋은 디자인 에이전트(spec `clay-skin`).
- 정적·로컬만: 서버, API 키, AI 호출, 비용이 필요한 기능은 넣지 않는다.
- 블로그 글 제출 예정 (Bonus Blog Prize). 과정 기록은 docs/blog/, docs/kiro-usage/, .still-kiroween/events.jsonl.
- 앱 화면 문구는 영어(심사위원이 해외). 문서와 커밋 메시지 본문은 한국어여도 된다.
- 세부 규칙: product.md(무엇), tech.md(어떻게), structure.md(어디에), design.md(어떻게 보이게), autonomy.md(혼자 일하는 법).

## 공개 문구 규칙 (2026-11-27 추가)
- README, 웹 데모, 확장 UI, 영상 자막, 제출 글 어디에도 다른 게임·작품 이름(예: 공포 연출의 참고작)을 쓰지 않는다. 연출은 "1-bit dithered horror"라고 부른다. 내부 설계 문서(design.md)의 참고작 언급은 그대로 둔다.
- 다른 사람 저장소의 규칙 원문을 화면이나 글에 싣지 않는다. 공개 저장소 조사는 집계 숫자로만 쓴다.
- 한 줄 소개(영어, 그대로 쓴다): "Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting."
