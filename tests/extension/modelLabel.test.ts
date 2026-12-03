import { describe, expect, it } from 'vitest';
import { displayModel } from '../../src/extension/modelLabel.js';

describe('displayModel', () => {
  it('drops the vendor prefix and keeps the last word', () => {
    expect(displayModel('GPT-5.6 Sol')).toBe('Sol');
    expect(displayModel('  GPT-5.6   Terra ')).toBe('Terra');
  });
  it('keeps single-word and empty names as they are', () => {
    expect(displayModel('Luna')).toBe('Luna');
    expect(displayModel('default')).toBe('default');
    expect(displayModel('  ')).toBe('');
  });
});
