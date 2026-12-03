import { describe, expect, it } from 'vitest';
import { parseDemoUrlParams } from '../../src/panel/urlParams';

describe('record URL parameter', () => {
  it('turns on only for record=1', () => {
    expect(parseDemoUrlParams('?record=1').record).toBe(true);
    expect(parseDemoUrlParams('?record=0').record).toBeUndefined();
    expect(parseDemoUrlParams('?record=yes').record).toBeUndefined();
    expect(parseDemoUrlParams('?record=1&record=1').record).toBeUndefined();
    expect(parseDemoUrlParams('').record).toBeUndefined();
  });

  it('keeps the other recording controls', () => {
    expect(parseDemoUrlParams('?record=1&sample=haunted-demo&haunt=0.4')).toEqual({
      record: true,
      sample: 'haunted-demo',
      haunt: 0.4,
    });
  });
});
