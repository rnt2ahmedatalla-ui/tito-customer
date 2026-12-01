import { supabase } from '@/lib/supabase';

/** بيبعت أي خطأ بيحصل في المتصفح لسجل الأخطاء في الأدمن. مجاني ومن غير خدمة برّه.
 *  محدود: نفس الخطأ مرة واحدة في الجلسة، وبحد أقصى 10 أخطاء في الجلسة. */
const APP = 'customer';
const seen = new Set<string>();
let sent = 0;
/** الضجيج (انتقالات الـview، ريسايز، إلغاءات) بيتسجل في السجل وبس، والسيرفر هو اللي بيقرر يبعت إشعار ولا لأ */
const DROP = /chrome-extension:|moz-extension:|safari-extension:|\[object Object\]/i;
let lastResize = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => { lastResize = Date.now(); }, { passive: true });
}

export function reportError(err: unknown, where?: string) {
  try {
    const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : JSON.stringify(err ?? 'unknown'));
    const nearResize = Date.now() - lastResize < 800;
    const tag = where ?? (nearResize ? 'viewport' : undefined);
    const msg = (tag ? `[${tag}] ` : '') + (e.message || String(e)).slice(0, 480);
    if (DROP.test(msg)) return;
    if (seen.has(msg) || sent >= 10) return;
    seen.add(msg);
    sent += 1;
    const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => PromiseLike<unknown>;
    void Promise.resolve(rpc('log_client_error', {
      p_app: APP,
      p_message: msg,
      p_stack: (e.stack ?? '').slice(0, 3000),
      p_url: location.pathname + location.search,
      p_ua: navigator.userAgent.slice(0, 300),
    })).catch(() => undefined);
  } catch {
    /* reporting must never crash the app */
  }
}

export function installErrorReporter() {
  if (typeof window === 'undefined' || import.meta.env.DEV) return;
  window.addEventListener('error', (ev) => reportError(ev.error ?? ev.message));
  window.addEventListener('unhandledrejection', (ev) => reportError(ev.reason, 'promise'));
}
