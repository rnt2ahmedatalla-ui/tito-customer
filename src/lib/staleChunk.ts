/**
 * بعد أي نشر، الملفات القديمة بتتمسح من السيرفر. لو التليفون لسه ماسك نسخة قديمة من الصفحة،
 * أول ما يفتح صفحة لسه ما اتحمّلتش بيقع في شاشة الخطأ. هنا بنصلّحها: تحديث جامد مرة واحدة بس.
 */
const KEY = 'tito.hard-reload-at';
const STALE_RE =
  /dynamically imported module|Importing a module script failed|error loading dynamically|ChunkLoadError|Unable to preload|vite:preloadError/i;

function recentReload(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    return Date.now() - last < 25_000;
  } catch {
    return true;
  }
}

/** تحديث جامد: رابط جديد بكويري عشان المتصفح مايستخدمش نسخة قديمة من index.html */
export function hardReload(): boolean {
  if (recentReload()) return false;
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* */
  }
  try {
    const u = new URL(window.location.href);
    u.searchParams.set('v', String(Date.now()));
    window.location.replace(u.toString());
  } catch {
    window.location.reload();
  }
  return true;
}

export function isStaleChunkError(e: unknown): boolean {
  const m = String((e as { message?: string } | null)?.message ?? e ?? '');
  return STALE_RE.test(m);
}

/** يسمع لأخطاء تحميل الملفات في أي مكان في الصفحة، مش بس جوه React */
export function installStaleChunkGuard(): void {
  if (!import.meta.env.PROD) return;
  const onErr = (e: unknown) => {
    if (isStaleChunkError(e)) hardReload();
  };
  window.addEventListener('vite:preloadError', (e) => {
    e.preventDefault?.();
    hardReload();
  });
  window.addEventListener('unhandledrejection', (e) => onErr(e.reason));
  window.addEventListener('error', (e) => onErr(e.error ?? e.message));
}
