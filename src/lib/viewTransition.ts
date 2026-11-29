/**
 * الموبايل: النسخة الكاملة (انتقال الصفحات بتلاشي، سحب النوافذ، ظهور القوائم بالتتابع).
 * اللابتوب الضعيف (مؤشر ماوس + ٤ أنوية أو أقل): نسخة أخف (تلاشي بسيط للصفحة من غير انتقال الصفحات ولا تتابع القوائم).
 */
const coarse = (): boolean => { try { return !!window.matchMedia?.('(pointer: coarse)').matches; } catch { return false; } };
const cores = (): number => (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
export const LITE: boolean = typeof window !== 'undefined' && !coarse() && cores() <= 4;
if (LITE && typeof document !== 'undefined') document.documentElement.classList.add('lite');

export const vtEnabled = (): boolean => {
  try {
    if (LITE || !coarse() || cores() < 2) return false;
    if (typeof document === 'undefined' || !('startViewTransition' in document)) return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    return localStorage.getItem('tito.vt') !== '0';
  } catch { return false; }
};
export const VT = vtEnabled();
