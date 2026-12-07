import { describe, expect, it } from 'vitest';
import { daysLabel, splitCountdown } from '../countdown';
import { formatDuration } from '../board';

describe('turn countdown', () => {
  it('splits 187 hours into 7 days and 19 hours', () => {
    expect(splitCountdown(187 * 3_600_000 + 5 * 60_000 + 9_000)).toEqual({ days: 7, hh: 19, mm: 5, ss: 9 });
  });
  it('under a day keeps hours', () => {
    expect(splitCountdown(3 * 3_600_000)).toEqual({ days: 0, hh: 3, mm: 0, ss: 0 });
  });
  it('never goes negative', () => {
    expect(splitCountdown(-5000)).toEqual({ days: 0, hh: 0, mm: 0, ss: 0 });
    expect(splitCountdown(Number.NaN)).toEqual({ days: 0, hh: 0, mm: 0, ss: 0 });
  });
  it('labels days in Arabic and English', () => {
    expect(daysLabel(1, true)).toBe('يوم');
    expect(daysLabel(2, true)).toBe('يومين');
    expect(daysLabel(7, true)).toBe('7 أيام');
    expect(daysLabel(7, false)).toBe('7 days');
  });
  it('board duration shows days instead of 187 hours', () => {
    expect(formatDuration(187 * 60, true)).toBe('7 أيام و19 س');
    expect(formatDuration(24 * 60, true)).toBe('يوم');
    expect(formatDuration(187 * 60, false)).toBe('7d 19h');
    expect(formatDuration(90, true)).toBe('ساعة و30 د');
  });
});
