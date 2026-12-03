import { describe, expect, it } from 'vitest';
import { buildEditorLayout } from '../../src/extension/layoutModel.js';

function sum(sizes: Array<number | undefined>): number {
  return sizes.reduce<number>((total, size) => total + (size ?? 0), 0);
}

describe('buildEditorLayout', () => {
  it('puts code left and splits the right column into scene over terminal', () => {
    const layout = buildEditorLayout(0.4, 0.62);
    expect(layout.orientation).toBe(0);
    expect(layout.groups).toHaveLength(2);
    expect(layout.groups[0]?.size).toBeCloseTo(0.4);
    const right = layout.groups[1];
    expect(right?.groups).toHaveLength(2);
    expect(right?.groups?.[0]?.size).toBeCloseTo(0.62);
    expect(right?.groups?.[1]?.size).toBeCloseTo(0.38);
  });

  it('keeps each level summing to 1', () => {
    const layout = buildEditorLayout();
    expect(sum(layout.groups.map((group) => group.size))).toBeCloseTo(1);
    expect(sum((layout.groups[1]?.groups ?? []).map((group) => group.size))).toBeCloseTo(1);
  });
});
