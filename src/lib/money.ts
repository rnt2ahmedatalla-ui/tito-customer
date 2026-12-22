import i18next from 'i18next';
const EGP_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EGP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** السعر بلغة الموقع: «١٥٠ ج» في العربي (أرقام لاتيني زي باقي الموقع)، و«EGP 150» في الإنجليزي */
export function formatEGP(amount: number): string {
  const lang = i18next.language ?? (typeof document !== 'undefined' ? document.documentElement.lang : 'ar');
  if (!lang || lang.startsWith('ar')) return `${Math.round(Number(amount) || 0).toLocaleString('en-US')} ج`;
  return EGP_FORMATTER.format(amount);
}

export function formatLatinNumber(value: number): string {
  return value.toLocaleString('en-US');
}
