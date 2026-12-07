import { describe, expect, it } from 'vitest';
import { findFirstOpenDay } from '../firstOpenDay';

describe('findFirstOpenDay', () => {
  it('skips closed/full days and returns the first with slots', async () => {
    const open = new Set(['2026-12-10', '2026-12-12']);
    expect(await findFirstOpenDay('2026-12-07', async (d) => open.has(d))).toBe('2026-12-10');
  });
  it('returns today when today has slots', async () => {
    expect(await findFirstOpenDay('2026-12-07', async () => true)).toBe('2026-12-07');
  });
  it('crosses month ends and survives errors', async () => {
    expect(await findFirstOpenDay('2026-12-30', async (d) => { if (d === '2026-12-30') throw new Error('x'); return d === '2027-01-02'; })).toBe('2027-01-02');
  });
  it('null when nothing open in range', async () => {
    expect(await findFirstOpenDay('2026-12-07', async () => false, 5)).toBeNull();
  });
});
