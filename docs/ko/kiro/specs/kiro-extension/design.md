# Design — kiro-extension (spec D)

## 파일 (spec D 소유)
```
src/extension/
├── extension.ts          # activate/deactivate — 등록만, 로직 없음
├── engine.ts             # ★ 통합 전 fakes, 통합 후 ../scanner
├── fakes.ts
├── workspaceSnapshot.ts  # 순수: (fileList, readFile, dateOf, today) → RepoSnapshot (scanner.buildSnapshot 사용은 통합 후)
├── gitDates.ts           # child_process로 git log -1 (주입 가능한 exec) + 캐시
├── diagnostics.ts        # 순수: ScanResult → { file, line, severity, message }[]  + vscode 어댑터
├── hover.ts              # 순수: (ghost, runs, today) → markdown 문자열
├── codeActions.ts        # 순수: Exorcism → { edits | diffDoc }
├── statusBar.ts          # 순수: 문구 계산
├── runsWatcher.ts        # .still-kiroween/runs/*.json 읽기·검증 (잘못된 JSON 무시)
├── panelProvider.ts      # WebviewViewProvider, HTML 생성(순수 함수 분리), 메시지 처리
└── vscodeAdapters.ts     # 위 순수 결과를 vscode API로 옮기는 얇은 층
tests/extension/*.test.ts  # vscode 없이 순수 모듈만
scripts/build-ext.mjs      # (필요하면 수정 가능)
```

## 테스트 전략
- 순수 모듈 단위 테스트 + property: diagnostics는 유령 수와 같은 개수, 같은 입력 같은 출력.
- vscode 어댑터는 얇게 유지하고 테스트하지 않는다 (사람이 G2에서 Kiro IDE로 직접 확인 — 확장 개발 호스트 실행: Kiro IDE에서 `F5` 또는 `.vsix` 설치).
- 웹뷰 HTML 생성은 순수 함수로: 자산 경로 치환, CSP nonce 포함 여부 테스트.
