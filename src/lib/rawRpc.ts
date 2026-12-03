import { supabase } from '@/lib/supabase';

/**
 * طريق احتياطي لاستدعاء دالة في الداتابيز من غير مكتبة Supabase خالص:
 * بنقرا التوكن من التخزين مباشرة ونبعت الطلب بـ fetch عادي.
 * بنستخدمه لما الطلب العادي يفشل قبل ما يوصل السيرفر (قفل الجلسة معلّق بين التطبيق المثبّت
 * والمتصفح، أو المكتبة رمت خطأ قبل الإرسال). للعمليات اللي ينفع تتكرر بأمان بس (الحفظ مش الحجز).
 */
const URL_BASE = import.meta.env.VITE_SUPABASE_URL as string;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const STORAGE_KEY = (() => {
  try {
    return `sb-${new URL(URL_BASE).hostname.split('.')[0]}-auth-token`;
  } catch {
    return 'sb-auth-token';
  }
})();

type StoredSession = { access_token?: string; expires_at?: number; currentSession?: StoredSession };

function readStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as StoredSession;
    return s?.access_token ? s : s?.currentSession?.access_token ? s.currentSession : null;
  } catch {
    return null;
  }
}

function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = setTimeout(() => reject(new Error('timed out')), ms);
    Promise.resolve(p).then(
      (v) => { clearTimeout(id); resolve(v); },
      (e) => { clearTimeout(id); reject(e); },
    );
  });
}

async function accessToken(): Promise<string> {
  const s = readStoredSession();
  const now = Math.floor(Date.now() / 1000);
  if (s?.access_token && (s.expires_at ?? 0) > now + 30) return s.access_token;
  // التوكن خلص: نجدّده (بحد أقصى 8 ثواني عشان ما نعلّقش)
  try {
    const { data } = await withTimeout(supabase.auth.refreshSession(), 8_000);
    if (data.session?.access_token) return data.session.access_token;
  } catch {
    /* نكمل تحت */
  }
  const again = readStoredSession();
  if (again?.access_token && (again.expires_at ?? 0) > now) return again.access_token;
  throw { message: 'Auth session missing', code: 'PGRST301' };
}

/** بيرمي خطأ بنفس شكل أخطاء Supabase (message/details/hint/code) عشان رسائل الأخطاء تفضل زي ما هي */
export async function rawRpc(fn: string, args: Record<string, unknown>, timeoutMs = 15_000): Promise<unknown> {
  const token = await accessToken();
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${URL_BASE}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        apikey: ANON,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(args),
      signal: ctrl.signal,
    });
    const text = await res.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!res.ok) {
      const b = (body && typeof body === 'object' ? body : { message: String(body || res.statusText) }) as Record<string, unknown>;
      throw { message: String(b.message ?? res.statusText), details: b.details ?? null, hint: b.hint ?? null, code: String(b.code ?? res.status) };
    }
    return body;
  } catch (e) {
    if (e && typeof e === 'object' && 'message' in e && !(e instanceof Error)) throw e;
    const err = e as Error;
    throw { message: `${err?.name ?? 'FetchError'}: ${err?.message ?? 'Failed to fetch'}`, details: '', hint: '', code: '' };
  } finally {
    clearTimeout(id);
  }
}

/** الطلب العادي بمهلة؛ لو فشل قبل ما يوصل (أو علّق) نجرّب الطريق الاحتياطي. للعمليات الآمنة التكرار بس. */
export async function safeRpc(fn: string, args: Record<string, unknown>, isRetryable: (err: unknown) => boolean): Promise<unknown> {
  const rpc = supabase.rpc.bind(supabase) as unknown as (f: string, a: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;
  let first: { data: unknown; error: unknown };
  try {
    first = await withTimeout(rpc(fn, args), 12_000);
  } catch (e) {
    first = { data: null, error: e instanceof Error ? { message: `${e.name}: ${e.message}`, details: '', hint: '', code: '' } : e };
  }
  if (!first.error) return first.data;
  if (!isRetryable(first.error)) throw first.error;
  return rawRpc(fn, args);
}
