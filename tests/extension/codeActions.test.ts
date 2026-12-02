import { describe, expect, it } from 'vitest';
import type { Exorcism } from '../../src/contracts.js';
import { buildCodeAction } from '../../src/extension/codeActions.js';

function exorcism(overrides: Partial<Exorcism> = {}): Exorcism {
  return {
    ghostId: 'ghost-1',
    title: 'Remove the dead path',
    diff: '--- a/.kiro/steering/rule.md\n+++ b/.kiro/steering/rule.md',
    note: 'Choose a replacement path.',
    edits: [{
      file: '.kiro/steering/rule.md',
      line: 4,
      newText: null
    }],
    ...overrides
  };
}

describe('buildCodeAction', () => {
  it('creates an Exorcise quick-fix plan from line edits', () => {
    const input = exorcism();

    expect(buildCodeAction(input)).toEqual({
      title: 'Exorcise: Remove the dead path',
      edits: [{
        file: '.kiro/steering/rule.md',
        line: 4,
        newText: null
      }]
    });
  });

  it('copies edits without mutating the exorcism', () => {
    const input = exorcism({
      edits: [{ file: '.kiro/steering/rule.md', line: 4, newText: '# replacement' }]
    });
    const result = buildCodeAction(input);

    expect(result).not.toBe(input);
    expect(result).toEqual({
      title: 'Exorcise: Remove the dead path',
      edits: [{ file: '.kiro/steering/rule.md', line: 4, newText: '# replacement' }]
    });
    if ('edits' in result) {
      result.edits[0]!.newText = '# changed outside';
    }
    expect(input.edits[0]?.newText).toBe('# replacement');
  });

  it('creates a diff document plan when no edits are available', () => {
    const input = exorcism({ edits: [] });

    expect(buildCodeAction(input)).toEqual({
      title: 'Exorcise: Remove the dead path',
      diffDoc: {
        title: 'Exorcise: Remove the dead path',
        content: input.diff
      }
    });
  });

  it('preserves an empty diff for the document adapter to display', () => {
    const result = buildCodeAction(exorcism({ edits: [], diff: '' }));

    expect(result).toEqual({
      title: 'Exorcise: Remove the dead path',
      diffDoc: {
        title: 'Exorcise: Remove the dead path',
        content: ''
      }
    });
  });
});
