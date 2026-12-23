import { z } from 'zod';

export const egyptianPhoneSchema = z
  .string()
  .regex(/^01[0125][0-9]{8}$/, 'invalid_phone');

/** أرقام عربي/فارسي → إنجليزي، شيل المسافات والشرط، و +20 / 0020 → 0 */
export function normalizePhone(raw: string): string {
  let s = (raw ?? '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[^0-9+]/g, '');
  if (s.startsWith('+20')) s = '0' + s.slice(3);
  else if (s.startsWith('0020')) s = '0' + s.slice(4);
  else if (s.startsWith('20') && s.length === 12) s = '0' + s.slice(2);
  else if (/^1[0125][0-9]{8}$/.test(s)) s = '0' + s;
  s = s.replace(/\+/g, '');
  // ‎+20 010… (كود مصر والصفر مع بعض) ← 010…
  return s.replace(/^00(?=1[0125][0-9]{8}$)/, '0');
}

export function isValidEgyptianPhone(phone: string): boolean {
  return egyptianPhoneSchema.safeParse(phone).success;
}

export function formatPhoneDisplay(phone: string): string {
  if (phone.length !== 11) return phone;
  return `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`;
}
