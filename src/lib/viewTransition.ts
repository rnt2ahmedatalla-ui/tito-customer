/** تلاشي بين الصفحات بالـView Transitions (المتصفحات اللي بتدعمه). على الأجهزة الضعيفة جدًا أو لو الحركة مقفولة بيرجع للتلاشي البسيط. */
export const vtEnabled = (): boolean => {
  try {
    if (localStorage.getItem('tito.vt') !== '1') return false; // مقفول كمبدأ: على جهاز بطيء (٦× أبطأ) بيزوّد التقطيع. بيتفعّل يدويًا للتجربة بس.
    if (typeof document === 'undefined' || !('startViewTransition' in document)) return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    return (navigator.hardwareConcurrency || 4) >= 2;
  } catch { return false; }
};
export const VT = vtEnabled();
