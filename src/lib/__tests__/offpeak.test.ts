import { describe, expect, it } from 'vitest';
import { offpeakPct, type OffRule } from '@/features/growth/offpeak';

const base = { offpeak_enabled: true };
const flags = (rules: OffRule[], on = true) => ({ ...base, offpeak_enabled: on, offpeak_rules: rules });

describe('offpeakPct (mirror of DB offpeak_pct)', () => {
  // 2026-12-01 is a Tuesday. 11:00Z = 13:00 Cairo.
  const tue13 = '2026-12-01T11:00:00Z';
  const tue16 = '2026-12-01T14:00:00Z';
  const fri13 = '2026-12-04T11:00:00Z';
  const rule = { on: true, days: [0, 1, 2, 3], from: '12:00', to: '15:00', pct: 15 };

  it('applies inside the window on a matching day', () => expect(offpeakPct(flags([rule]), tue13)).toBe(15));
  it('ignores times outside the window', () => expect(offpeakPct(flags([rule]), tue16)).toBe(0));
  it('ignores other days', () => expect(offpeakPct(flags([rule]), fri13)).toBe(0));
  it('is zero when the feature is off', () => expect(offpeakPct(flags([rule], false), tue13)).toBe(0));
  it('respects paused rules', () => expect(offpeakPct(flags([{ ...rule, on: false }]), tue13)).toBe(0));
  it('takes the best rule and caps at 50', () => expect(offpeakPct(flags([rule, { ...rule, pct: 80 }]), tue13)).toBe(50));
  it('filters by service', () => {
    expect(offpeakPct(flags([{ ...rule, services: ['a'] }]), tue13, 'b')).toBe(0);
    expect(offpeakPct(flags([{ ...rule, services: ['a'] }]), tue13, 'a')).toBe(15);
  });
});
