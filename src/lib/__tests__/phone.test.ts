import { describe, it, expect } from 'vitest';
import { isValidEgyptianPhone, egyptianPhoneSchema, normalizePhone } from '../phone';

describe('egyptian phone validation', () => {
  it('accepts valid numbers', () => {
    expect(isValidEgyptianPhone('01012345678')).toBe(true);
    expect(isValidEgyptianPhone('01112345678')).toBe(true);
    expect(isValidEgyptianPhone('01212345678')).toBe(true);
    expect(isValidEgyptianPhone('01512345678')).toBe(true);
  });

  it('rejects invalid numbers', () => {
    expect(isValidEgyptianPhone('02012345678')).toBe(false);
    expect(isValidEgyptianPhone('0101234567')).toBe(false);
    expect(isValidEgyptianPhone('abc')).toBe(false);
    expect(egyptianPhoneSchema.safeParse('').success).toBe(false);
  });
});

describe('normalizePhone', () => {
  it('turns every pasted form of the same mobile into 01…', () => {
    for (const v of ['01000000294', '+20 10 00000294', '+20 0100 000 0294', '0020 100 000 0294', '201000000294', '1000000294', '٠١٠٠٠٠٠٠٢٩٤', '010-0000-0294', '\u202a+20 10 00000294\u202c']) {
      expect(normalizePhone(v), v).toBe('01000000294');
    }
  });
});
