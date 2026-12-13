import { supabase } from '@/lib/supabase';

/** بيبعت أي خطأ بيحصل في المتصفح لسجل الأخطاء في الأدمن. مجاني ومن غير خدمة برّه.
 *  محدود: نفس الخطأ مرة واحدة في الجلسة، وبحد أقصى 10 أخطاء في الجلسة. */
const APP = 'customer';
const seen = new Set<string>();
let sent = 0;
/** الضجيج (انتقالات الـview، ريسايز، إلغاءات) بيتسجل في السجل وبس، والسيرفر هو اللي بيقرر يبعت إشعار ولا لأ */
const DROP = /chrome-extension:|moz-extension:|safari-extension:|\[object Object\]/i;
/** حالات عادية مش أعطال: انتقال View اتلغى لأنه اتبدل بانتقال أحدث (React)، أو التوكن بتاع الجلسة انتهى.
 *  دي مش «خطأ حقيقي» — بنتجاهلها، والتوكن بنجدده بدل ما نبعت إشعار أحمر. */
const SUPERSEDED = /view transition|transition was aborted|transition was skipped/i;
const AUTH_STALE = /InvalidJWTToken|Invalid value for JWT claim|JWT expired|invalid jwt/i;
let lastRefresh = 0;
function refreshSessionQuietly() {
  const now = Date.now();
  if (now - lastRefresh < 30_000) return; // مش هنعمل ريفريش كل ثانية
  lastRefresh = now;
  void supabase.auth.refreshSession().catch(() => undefined);
}
let lastResize = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => { lastResize = Date.now(); }, { passive: true });
}

/** لو التسجيل نفسه ما وصلش (النت فاصل) بنحفظه ونبعته أول ما الموقع يفتح تاني */
const QUEUE = 'tito_err_q';
type Payload = Record<string, string>;
function queue(p: Payload) {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE) || '[]') as Payload[];
    q.push(p);
    localStorage.setItem(QUEUE, JSON.stringify(q.slice(-5)));
  } catch {
    /* ignore */
  }
}
function send(p: Payload) {
  const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => PromiseLike<{ error: unknown }>;
  void Promise.resolve(rpc('log_client_error', p))
    .then((r) => { if (r?.error) queue(p); })
    .catch(() => queue(p));
}
function flushQueue() {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE) || '[]') as Payload[];
    localStorage.removeItem(QUEUE);
    q.forEach(send);
  } catch {
    /* ignore */
  }
}

export function reportError(err: unknown, where?: string) {
  try {
    const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : JSON.stringify(err ?? 'unknown'));
    const nearResize = Date.now() - lastResize < 800;
    const tag = where ?? (nearResize ? 'viewport' : undefined);
    const msg = (tag ? `[${tag}] ` : '') + (e.message || String(e)).slice(0, 480);
    if (DROP.test(msg)) return;
    if (SUPERSEDED.test(msg)) return;
    if (AUTH_STALE.test(msg)) { refreshSessionQuietly(); return; }
    if (seen.has(msg) || sent >= 10) return;
    seen.add(msg);
    sent += 1;
    send({
      p_app: APP,
      p_message: msg,
      p_stack: (e.stack ?? '').slice(0, 3000),
      p_url: location.pathname + location.search,
      p_ua: navigator.userAgent.slice(0, 300),
    });
  } catch {
    /* reporting must never crash the app */
  }
}

export function installErrorReporter() {
  if (typeof window === 'undefined' || import.meta.env.DEV) return;
  window.addEventListener('error', (ev) => reportError(ev.error ?? ev.message));
  window.addEventListener('unhandledrejection', (ev) => reportError(ev.reason, 'promise'));
  setTimeout(flushQueue, 4000);
}
