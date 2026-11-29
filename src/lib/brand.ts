/** اسم العرض الموحّد: «Tito's Studio» (من غير ما نغيّر بيانات الإعدادات نفسها) */
export const BRAND = "Tito's Studio";
export function brandName(shop?: string | null): string {
  const s = (shop ?? '').trim();
  if (!s || /^tito[’']?s?\s+studio$/i.test(s) || /^tito$/i.test(s)) return BRAND;
  return s;
}
