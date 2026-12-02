import { describe, expect, expectTypeOf, test } from 'vitest';
import type { ExorciseFn, Ghost, HauntingAtFn, ScanFn } from '../../src/contracts.js';
import { exorcise, hauntingAt, scan } from '../../src/scanner/index.js';
import { makeSnapshot } from './fixtures.js';

describe('scanner public API', () => {
  test('exports each operation with its contract signature', () => {
    expectTypeOf(scan).toEqualTypeOf<ScanFn>();
    expectTypeOf(hauntingAt).toEqualTypeOf<HauntingAtFn>();
    expectTypeOf(exorcise).toEqualTypeOf<ExorciseFn>();
  });

  test('makes all public operations available from one module', () => {
    const snapshot = makeSnapshot({
      files: { '.kiro/steering/healthy.md': 'Use `src/live.ts`.', 'src/live.ts': '' }
    });
    const ghost = makeGhost();

    expect(scan(snapshot).ghosts).toEqual([]);
    expect(hauntingAt(ghost, '2026-01-09')).toMatchObject({
      ghostId: ghost.id,
      daysNeglected: 8,
      stage: 'suspicious'
    });
    expect(exorcise(ghost, snapshot)).toMatchObject({ ghostId: ghost.id });
  });
});

function makeGhost(): Ghost {
  return {
    id: '.kiro/steering/missing.md',
    ruleFile: '.kiro/steering/missing.md',
    kind: 'possessing',
    evidence: [{
      code: 'dead-path',
      message: 'The referenced path is missing.',
      line: 1,
      excerpt: 'Read `src/missing.ts`.'
    }],
    maxStage: 'scary',
    possesses: [],
    since: '2026-01-01'
  };
}
