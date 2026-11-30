import { describe, expect, it } from 'vitest';
import { isMissingFunction } from '../rpcMissing';

describe('isMissingFunction', () => {
  it('detects PostgREST and Postgres missing-function errors', () => {
    expect(isMissingFunction({ code: 'PGRST202', message: 'x' })).toBe(true);
    expect(isMissingFunction({ code: '42883' })).toBe(true);
    expect(isMissingFunction({ message: 'Could not find the function public.create_bookings_atomic' })).toBe(true);
  });
  it('does not treat booking errors as missing', () => {
    expect(isMissingFunction({ code: 'P0001', message: 'SLOT_TAKEN' })).toBe(false);
    expect(isMissingFunction(null)).toBe(false);
  });
});
