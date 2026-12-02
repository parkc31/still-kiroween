import { describe, expect, test } from 'vitest';
import type { Ghost, GhostKind, Stage } from '../../src/contracts.js';
import { GRACE_DAYS, hauntingAt } from '../../src/scanner/haunting.js';

function makeGhost(kind: GhostKind, maxStage: Stage, since = '2026-01-01'): Ghost {
  return {
    id: `${kind}-ghost`,
    ruleFile: `.kiro/steering/${kind}.md`,
    kind,
    evidence: [],
    maxStage,
    possesses: [],
    since
  };
}

describe('hauntingAt', () => {
  test('keeps possessing ghosts cute through the seven-day grace period', () => {
    const haunting = hauntingAt(makeGhost('possessing', 'scary'), '2026-01-08');

    expect(GRACE_DAYS).toBe(7);
    expect(haunting).toEqual({
      ghostId: 'possessing-ghost',
      stage: 'cute',
      daysNeglected: 7,
      spread: 0,
      final: false
    });
  });

  test('spreads possessing ghosts after grace and escalates their stage', () => {
    const haunting = hauntingAt(makeGhost('possessing', 'scary'), '2026-01-22');

    expect(haunting).toEqual({
      ghostId: 'possessing-ghost',
      stage: 'scary',
      daysNeglected: 21,
      spread: 0.308,
      final: false
    });
  });

  test('uses the slower zombie spread rate and caps the visual stage', () => {
    const haunting = hauntingAt(makeGhost('zombie', 'suspicious'), '2026-01-22');

    expect(haunting).toEqual({
      ghostId: 'zombie-ghost',
      stage: 'suspicious',
      daysNeglected: 21,
      spread: 0.238,
      final: false
    });
  });

  test('marks a ghost final when its spread reaches one', () => {
    const haunting = hauntingAt(makeGhost('zombie', 'scary'), '2026-03-08');

    expect(haunting).toMatchObject({
      daysNeglected: 66,
      spread: 1,
      stage: 'scary',
      final: true
    });
  });

  test('makes wandering ghosts suspicious after grace without spreading them', () => {
    const haunting = hauntingAt(makeGhost('wandering', 'suspicious'), '2026-01-09');

    expect(haunting).toEqual({
      ghostId: 'wandering-ghost',
      stage: 'suspicious',
      daysNeglected: 8,
      spread: 0,
      final: false
    });
  });

  test('treats a date before the rule modification as zero neglected days', () => {
    const haunting = hauntingAt(makeGhost('possessing', 'scary'), '2025-12-31');

    expect(haunting).toMatchObject({
      daysNeglected: 0,
      spread: 0,
      stage: 'cute',
      final: false
    });
  });
});
