import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import type { Ghost, Stage } from '../../src/contracts.js';
import { detectZeroMatch } from '../../src/scanner/detect/zeroMatch.js';
import { hauntingAt } from '../../src/scanner/haunting.js';
import { scan } from '../../src/scanner/index.js';
import { parseSteering } from '../../src/scanner/parse/steering.js';
import { makeSnapshot } from './fixtures.js';
import {
  dayOffsetArbitrary,
  fileMatchPairArbitrary,
  ghostArbitrary,
  isoDate,
  snapshotArbitrary
} from './arbitraries.js';

const STAGE_ORDER: Readonly<Record<Stage, number>> = {
  cute: 0,
  suspicious: 1,
  scary: 2
};
const RULE_PATH = '.kiro/steering/generated.md';

describe('scanner properties', () => {
  test('P1 returns the same scan result for the same arbitrary snapshot', () => {
    fc.assert(fc.property(snapshotArbitrary, snapshot => {
      expect(scan(snapshot)).toEqual(scan(snapshot));
    }));
  });

  test('P2 never reduces spread as today moves forward', () => {
    fc.assert(fc.property(
      ghostArbitrary,
      dayOffsetArbitrary,
      dayOffsetArbitrary,
      (ghost, firstOffset, secondOffset) => {
        const earlierOffset = Math.min(firstOffset, secondOffset);
        const laterOffset = Math.max(firstOffset, secondOffset);
        const earlier = hauntingAt(withSince(ghost, isoDate(0)), isoDate(earlierOffset));
        const later = hauntingAt(withSince(ghost, isoDate(0)), isoDate(laterOffset));

        expect(earlier.spread).toBeLessThanOrEqual(later.spread);
      }
    ));
  });

  test('P3 keeps spread and stages within their contractual bounds', () => {
    fc.assert(fc.property(ghostArbitrary, dayOffsetArbitrary, (ghost, todayOffset) => {
      const haunting = hauntingAt(ghost, isoDate(todayOffset));

      expect(haunting.spread).toBeGreaterThanOrEqual(0);
      expect(haunting.spread).toBeLessThanOrEqual(1);
      expect(STAGE_ORDER[haunting.stage]).toBeLessThanOrEqual(STAGE_ORDER[ghost.maxStage]);
      expect(haunting.final).toBe(haunting.spread === 1);
    }));
  });

  test('P4 clears zero-match evidence when a matching file is added', () => {
    fc.assert(fc.property(fileMatchPairArbitrary, ({ pattern, matchingFile }) => {
      const ruleText = steeringFor(pattern);
      const unmatched = makeSnapshot({
        files: { [RULE_PATH]: ruleText, 'docs/readme.txt': '' }
      });
      const matched = makeSnapshot({
        files: { ...unmatched.contents, [matchingFile]: '' }
      });
      const rule = parseSteering(RULE_PATH, ruleText);

      expect(detectZeroMatch(rule, unmatched)).toHaveLength(1);
      expect(detectZeroMatch(rule, matched)).toEqual([]);
    }));
  });

  test('P5 does not mutate arbitrary scan input', () => {
    fc.assert(fc.property(snapshotArbitrary, snapshot => {
      const before = structuredClone(snapshot);

      scan(snapshot);

      expect(snapshot).toEqual(before);
    }));
  });
});

function withSince(ghost: Ghost, since: string): Ghost {
  return { ...ghost, since };
}

function steeringFor(pattern: string): string {
  return [
    '---',
    'inclusion: fileMatch',
    `fileMatchPattern: "${pattern}"`,
    '---',
    'Follow this rule.'
  ].join('\n');
}
