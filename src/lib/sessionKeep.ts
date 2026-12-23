/**
 * نسخة احتياطية من refresh token عشان العميل يسجّل مرة واحدة ويفضل داخل:
 *  - كوكي عادي: iOS بينسخه من Safari للتطبيق المثبّت.
 *  - كوكي من السيرفر (functions/api/keep.js): بيفضل حتى لو Safari مسح التخزين بعد ٧ أيام.
 */
const RT_COOKIE = 'tito_rt';
const ENDPOINT = '/api/keep';

const isWebKit = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) || (/Safari/i.test(ua) && !/Chrome|Chromium|Edg|Android/i.test(ua));
};

let lastKept: string | null = null;

export function keepToken(token: string | null): void {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = token
      ? `${RT_COOKIE}=${encodeURIComponent(token)}; Max-Age=34560000; Path=/; SameSite=Strict${secure}`
      : `${RT_COOKIE}=; Max-Age=0; Path=/; SameSite=Strict${secure}`;
  } catch {
    /* ignore */
  }
  // النسخة اللي على السيرفر لازمة لـ Safari بس — باقي المتصفحات تخزينها ثابت
  if (!isWebKit() || lastKept === token) return;
  lastKept = token;
  void fetch(ENDPOINT, {
    method: token ? 'POST' : 'DELETE',
    headers: { 'x-tito': '1', 'content-type': 'application/json' },
    body: token ? JSON.stringify({ rt: token }) : undefined,
    keepalive: true,
  }).catch(() => { lastKept = null; });
}

function readCookie(): string | null {
  try {
    const m = document.cookie.match(new RegExp(`(?:^|; )${RT_COOKIE}=([^;]*)`));
    return m && m[1] ? decodeURIComponent(m[1]) : null;
  } catch {
    return null;
  }
}

async function readServer(): Promise<string | null> {
  if (!isWebKit()) return null;
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), 3_000);
  try {
    const res = await fetch(ENDPOINT, { headers: { 'x-tito': '1' }, cache: 'no-store', signal: ctrl.signal });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    return ((await res.json()) as { rt?: string | null }).rt || null;
  } catch {
    return null;
  } finally {
    clearTimeout(id);
  }
}

/** كل النسخ المحفوظة من غير تكرار (الكوكي العادي الأول) */
export async function keptTokens(): Promise<string[]> {
  const local = readCookie();
  const server = await readServer();
  return [...new Set([local, server].filter((x): x is string => !!x))];
}

/** نطلب من المتصفح مايمسحش تخزين الموقع لما مساحة الموبايل تقل (فايرفوكس بيسأل المستخدم، فبنسيبه) */
export function askPersistentStorage(): void {
  try {
    if (/Firefox/i.test(navigator.userAgent)) return;
    void navigator.storage?.persist?.().catch(() => false);
  } catch {
    /* ignore */
  }
}

/** رد نهائي من السيرفر إن التوكن مرفوض — غير كده (نت فاصل، مهلة، عطل ٥٠٠) النسخة بتفضل ونجرّب تاني */
export function isFinalAuthError(e: unknown): boolean {
  const x = e as { name?: string; status?: number } | null;
  return !!x && x.name !== 'AuthRetryableFetchError' && [400, 401, 403, 404].includes(x.status ?? 0);
}

/** الحساب نفسه اتمسح (مش توكن قديم ولا ساعة موبايل غلط) */
export function isAccountGone(e: unknown): boolean {
  const x = e as { code?: string; message?: string } | null;
  return x?.code === 'user_not_found' || /user (from sub claim in jwt )?(does not exist|not found)/i.test(x?.message ?? '');
}
