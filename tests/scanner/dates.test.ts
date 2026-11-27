/**
 * dates.ts 테스트.
 */
import { describe, it, expect } from 'vitest';
import { daysBetween, today } from '../../src/scanner/dates.js';

describe('daysBetween', () => {
  it('calculates positive difference', () => {
    expect(daysBetween('2024-01-01', '2024-01-10')).toBe(9);
  });

  it('calculates negative difference', () => {
    expect(daysBetween('2024-01-10', '2024-01-01')).toBe(-9);
  });

  it('returns 0 for same date', () => {
    expect(daysBetween('2024-01-01', '2024-01-01')).toBe(0);
  });

  it('handles month boundaries', () => {
    expect(daysBetween('2024-01-31', '2024-02-01')).toBe(1);
  });

  it('handles year boundaries', () => {
    expect(daysBetween('2023-12-31', '2024-01-01')).toBe(1);
  });

  it('handles leap year', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2); // 2024는 윤년
    expect(daysBetween('2023-02-28', '2023-03-01')).toBe(1); // 2023은 평년
  });

  it('uses UTC not local timezone', () => {
    // UTC 기준으로 계산되므로 시간대와 무관하게 일관된 결과
    const days = daysBetween('2024-01-01', '2024-01-02');
    expect(days).toBe(1);
  });
});

describe('today', () => {
  it('returns YYYY-MM-DD format', () => {
    const result = today();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('returns valid date', () => {
    const result = today();
    const parsed = new Date(result + 'T00:00:00Z');
    expect(parsed.toString()).not.toBe('Invalid Date');
  });
});
