/**
 * تطبيع نص عربي للبحث: يشيل التشكيل والتطويل، ويوحّد الهمزات (أ إ آ ← ا)،
 * والتاء المربوطة (ة ← ه)، والألف المقصورة (ى ← ي)، ويحوّل الأرقام العربي لإنجليزي.
 */
export const normText = (v: string) =>
  (v || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s+/g, ' ')
    .trim();

/**
 * هل البحث بيلاقي حاجة في أي من الحقول؟
 * كل كلمة في البحث لازم تظهر، ولو فيه 3 أرقام أو أكتر بيدوّر في الأرقام لوحدها (موبايل / تاريخ).
 */
export const hitText = (q: string, ...fields: Array<string | null | undefined>) => {
  const query = normText(q);
  if (!query) return true;
  const words = query.split(' ').filter(Boolean);
  const hay = normText(fields.filter(Boolean).join(' '));
  const digits = (q || '').replace(/\D/g, '');
  if (digits.length >= 3 && fields.join(' ').replace(/\D/g, '').includes(digits)) return true;
  return words.every((w) => hay.includes(w));
};
