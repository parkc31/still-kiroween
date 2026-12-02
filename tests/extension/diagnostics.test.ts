import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Ghost, ScanResult } from '../../src/contracts.js';
import { buildDiagnostics } from '../../src/extension/diagnostics.js';

function ghost(index: number, kind: Ghost['kind']): Ghost {
  return {
    id: `ghost-${index}`,
    ruleFile: `.kiro/steering/rule-${index}.md`,
    kind,
    evidence: [{
      code: 'zero-match',
      message: `Rule ${index} is never loaded.`,
      line: index + 1,
      excerpt: 'inclusion: fileMatch'
    }],
    maxStage: 'suspicious',
    possesses: [],
    since: '2026-11-28'
  };
}

function result(ghosts: Ghost[]): ScanResult {
  return {
    repo: 'workspace',
    isDemo: false,
    scannedAt: '2026-12-01',
    agents: [],
    ghosts,
    healthyRules: []
  };
}

describe('buildDiagnostics', () => {
  it('maps error ghosts to error diagnostics and preserves evidence lines', () => {
    const diagnostic = buildDiagnostics(result([ghost(1, 'possessing')]))[0];

    expect(diagnostic).toEqual({
      file: '.kiro/steering/rule-1.md',
      line: 2,
      severity: 'error',
      message: 'Rule 1 is never loaded.'
    });
  });

  it('maps zombie ghosts to errors and wandering ghosts to warnings', () => {
    const diagnostics = buildDiagnostics(result([
      ghost(1, 'zombie'),
      ghost(2, 'wandering')
    ]));

    expect(diagnostics.map(({ severity }) => severity)).toEqual(['error', 'warning']);
  });

  it('uses line zero when evidence has no line', () => {
    const missingLine: Ghost = {
      ...ghost(1, 'wandering'),
      evidence: [{
        code: 'zero-match',
        message: 'Rule 1 is never loaded.',
        excerpt: 'inclusion: fileMatch',
        line: undefined
      }]
    };

    expect(buildDiagnostics(result([missingLine]))[0]?.line).toBe(0);
  });

  it('produces one deterministic diagnostic per ghost', () => {
    fc.assert(fc.property(
      fc.array(fc.constantFrom<Ghost['kind']>('possessing', 'zombie', 'wandering')),
      (kinds) => {
        const ghosts = kinds.map((kind, index) => ghost(index, kind));
        const first = buildDiagnostics(result(ghosts));
        const second = buildDiagnostics(result(ghosts));

        expect(first).toHaveLength(ghosts.length);
        expect(second).toEqual(first);
      }
    ));
  });
});
