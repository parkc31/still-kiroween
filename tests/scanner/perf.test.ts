import { expect, test } from 'vitest';
import { scan } from '../../src/scanner/index.js';
import { makeSnapshot } from './fixtures.js';

const SOURCE_FILE_COUNT = 4_999;
const TOTAL_FILE_COUNT = 5_000;
const MAX_SCAN_DURATION_MS = 200;

const largeSnapshot = makeSnapshot({
  files: Object.fromEntries([
    ...Array.from({ length: SOURCE_FILE_COUNT }, (_, index) => [
      `src/modules/module-${index}/file-${index}.ts`,
      'export const value = 1;'
    ]),
    [
      '.kiro/steering/go-only.md',
      [
        '---',
        'inclusion: fileMatch',
        'fileMatchPattern: "**/*.go"',
        '---',
        'Apply these rules to Go files.'
      ].join('\n')
    ]
  ])
});

test('scans a 5,000-file snapshot in 200ms or less', () => {
  expect(largeSnapshot.files).toHaveLength(TOTAL_FILE_COUNT);

  scan(largeSnapshot);

  const startedAt = performance.now();
  const result = scan(largeSnapshot);
  const elapsedMs = performance.now() - startedAt;

  expect(result.ghosts).toHaveLength(1);
  expect(elapsedMs).toBeLessThanOrEqual(MAX_SCAN_DURATION_MS);
});
