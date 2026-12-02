# Implementation Plan — kiro-extension (spec D)

> 규칙: `.kiro/steering/autonomy.md`. 소유: `src/extension/**`, `tests/extension/**`, `scripts/build-ext.mjs`.
> 1~8은 가짜 엔진으로 병렬 가능. "(main 전용)"은 main에서만. vscode import는 extension.ts·vscodeAdapters.ts·panelProvider.ts에만.

- [x] 1. 엔진 경계, 가짜 엔진, 워크스페이스 스냅샷 (순수)
  - 검증: `npx vitest run tests/extension/workspaceSnapshot.test.ts`
  - _Requirements: 1.2_
- [x] 2. git 날짜 조회 + 캐시 (exec 주입)
  - 검증: `npx vitest run tests/extension/gitDates.test.ts`
  - _Requirements: 1.2, 1.3_
- [x] 3. 진단·호버·상태 표시줄 문구 (순수)
  - 검증: `npx vitest run tests/extension/diagnostics.test.ts tests/extension/hover.test.ts tests/extension/statusBar.test.ts`
  - _Requirements: 2.1, 2.2, 2.5_
- [x] 4. Quick Fix 편집 계산 (순수)
  - 검증: `npx vitest run tests/extension/codeActions.test.ts`
  - _Requirements: 2.3_
- [x] 5. 러너 상태 감시 (`runsWatcher.ts`)
  - 검증: `npx vitest run tests/extension/runsWatcher.test.ts`
  - _Requirements: 4.1_
- [x] 6. 웹뷰 HTML 생성과 메시지 처리 (순수 부분 + provider)
  - 검증: `npx vitest run tests/extension/panelProvider.test.ts`
  - _Requirements: 3.1, 3.2_
- [x] 7. vscode 어댑터와 activate 등록 (진단, 호버, Quick Fix, 파일 배지, 상태 표시줄, 명령, 감시, 디바운스)
  - 검증: `npm run build:ext && npx tsc --noEmit`
  - _Requirements: 1.1, 2.1–2.5, 4.1–4.3, 5.1_
- [x] 8. 패키징 확인
  - 검증: `npm run package`
  - _Requirements: 5.2_
- [ ] 9. (main 전용) 실제 엔진 통합 (`engine.ts` 교체) + 데모 저장소 스냅샷으로 진단 수 검증 테스트
  - 검증: `npx vitest run tests/extension/integration.test.ts && npm run package`
