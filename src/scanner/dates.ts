/**
 * 날짜 계산 (ISODate = YYYY-MM-DD).
 */
import type { ISODate } from '../contracts.js';

/**
 * 두 날짜 사이의 일수 (UTC 기준). d2 - d1의 정수 일수.
 * d1이 d2보다 미래면 음수.
 */
export function daysBetween(d1: ISODate, d2: ISODate): number {
  const t1 = new Date(d1 + 'T00:00:00Z').getTime();
  const t2 = new Date(d2 + 'T00:00:00Z').getTime();
  const diff = t2 - t1;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

/**
 * 오늘 날짜를 ISODate로 반환 (UTC 기준).
 */
export function today(): ISODate {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
