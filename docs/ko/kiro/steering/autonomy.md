---
inclusion: always
name: autonomy
description: 사람 없이 혼자 끝까지 일하는 규칙. 작업 단위, 완료 조건, 결정 방식, 막혔을 때 절차, 금지 사항.
---

# 자율 실행 규칙 (사람에게 묻지 않고 끝까지)

## 한 번에 한 작업
1. `.kiro/specs/<spec>/requirements.md`와 `design.md`를 읽는다.
2. `tasks.md`에서 체크 안 된(`- [ ]`) 가장 앞 번호 필수 작업 **하나**를 고른다. `- [ ]*`(선택 작업)는 필수 작업이 다 끝난 뒤에만 한다.
3. 하위 작업(1.1, 1.2…)이 있으면 하위 작업 하나가 한 단위다. 하위 작업이 다 끝나면 상위 작업도 체크한다.
4. 작업에 "(main 전용)"이 붙어 있고 `git branch --show-current`가 `main`이 아니면 **아무것도 바꾸지 말고** `WAITING_FOR_MERGE`라고만 출력하고 끝낸다.

## 완료 조건 (전부 만족해야 체크)
- 작업의 `검증:` 줄 명령이 통과한다.
- `npm run verify`가 통과한다 (typecheck + test + build).
- 작업이 요구한 파일이 실제로 있다.
- 그 다음에만: tasks.md 해당 줄을 `- [x]`로 바꾸고 → `docs/kiro-usage/<브랜치>.md`(브랜치 이름의 `/`는 `-`로, 예: `spec-ghost-scanner.md`)에 한 줄 (Kiro가 예상과 다르게 동작한 점이 있으면 `  - surprise:` 한 줄 추가) → `git add -A && git commit -m "feat(<spec>): <작업 번호> <요약>"`.

## 애매할 때 결정하는 법 (묻지 않는다)
- product.md → tech.md → design.md → spec design.md 순서로 근거를 찾는다.
- 그래도 없으면 **가장 단순하고 되돌리기 쉬운 쪽**을 고르고 `docs/decisions-auto.md`에 `- YYYY-MM-DD | <spec> <작업> | 결정 | 이유` 한 줄을 남긴다.
- 범위를 넓히지 않는다. 작업에 없는 기능, 리팩터링, 의존성, 파일을 만들지 않는다.

## 막혔을 때
- 같은 실패로 고치기를 3번 시도해도 안 되면 멈춘다.
- `BLOCKED.md`에 append: `- [<spec>] <작업 번호> | 무엇이 막혔나 | 마지막 에러 한 줄 | 사람이 할 일`.
- 그 작업은 체크하지 않고, 의존하지 않는 다음 작업이 있으면 그걸 한다. 없으면 끝낸다.
- 테스트를 지우거나 약하게 만들거나 `skip`해서 통과시키지 않는다. 타입 에러를 `any`나 `@ts-ignore`로 덮지 않는다.

## 금지
- `git push`, `git reset --hard`, `git clean`, `rm -rf`, `npm install`, `package.json` 수정, `src/contracts.ts` 수정, `.kiro/steering`·`.kiro/agents` 수정, 다른 spec 소유 폴더 수정 (structure.md)
- `tasks.md`의 체크박스 외 변경(작업 추가·삭제·`검증:` 줄 수정), 테스트 파일 삭제, `.skip`·`.only`·`@ts-ignore` 추가, 테스트 개수 줄이기 — 하네스가 매 반복 확인하고 되돌리게 한다. 디자인 평가 피드백 작업(`9.N`)은 하네스가 추가한다.
- 네트워크 요청이 필요한 테스트
- 사람에게 질문하기, 확인 기다리기

## 컨텍스트 아끼기
- 필요한 파일만 읽는다. `node_modules`, `dist`, `logs`는 읽지 않는다.
- 독립적인 조사나 테스트 작성은 subagent에게 나눠도 된다. 같은 파일을 두 subagent가 동시에 고치게 하지 않는다.
